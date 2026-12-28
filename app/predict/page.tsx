'use client';
import { useState, useEffect, useCallback, useRef } from 'react';
import { createClient } from '@/lib/supabase-browser';
import NationShareCard from '@/components/NationShareCard';
import LeagueJoinPrompt from '@/components/LeagueJoinPrompt';
import { trackSignup, trackPredictionCreated, trackRepeatPrediction } from '@/lib/analytics';

const supabase = createClient();

type Match = {
  id: number;
  api_id: number;
  home_team: string;
  away_team: string;
  home_team_logo: string | null;
  away_team_logo: string | null;
  kickoff: string;
  status: string;
  league: string;
  competition: string;
};
type CommunityStats = {
  home: number;
  draw: number;
  away: number;
  total: number;
};

const LEAGUES = [
  { key: 'EPL 2026/27',      label: 'EPL',      icon: '&#x1F3F4;',           color: '#8B5CF6', active: true },
  { key: 'UCL 2026/27',      label: 'UCL',       icon: '&#x2B50;',            color: '#A78BFA', active: true },
  { key: 'FA Cup 2026/27',     label: 'FA Cup',    icon: '&#x1F3C6;',           color: '#DC2626', active: true },
  { key: 'Liga 1 2026/27',   label: 'Liga 1',    icon: '&#x1F1EE;&#x1F1E9;', color: '#CE1126', active: true },
  { key: 'Ghana PL 2026/27', label: 'Ghana PL',  icon: '&#x1F1EC;&#x1F1ED;', color: '#F59E0B', active: true },
  { key: 'NPFL 2026/27',     label: 'NPFL',      icon: '&#x1F1F3;&#x1F1EC;', color: '#008751', active: false },
  { key: 'ISL 2026/27',      label: 'ISL',       icon: '&#x1F1EE;&#x1F1F3;', color: '#FF6B35', active: true },
];

// Lets competition pages deep-link to a tab, e.g. /predict?league=fa-cup
function leagueFromParam(p: string | null): string | null {
  if (!p) return null;
  const norm = (x: string) => x.toLowerCase().replace(/[^a-z0-9]/g, '');
  const v = norm(p);
  const hit = LEAGUES.find(l => l.active && (norm(l.label) === v || norm(l.key) === v));
  return hit ? hit.key : null;
}

function formatKickoffLocal(kickoffUtc: string): string {
  const utcString = kickoffUtc.endsWith('Z') ? kickoffUtc : kickoffUtc.replace(' ', 'T') + 'Z';
  const date = new Date(utcString);
  const browserTz = Intl.DateTimeFormat().resolvedOptions().timeZone;
  const tzMap: { [key: string]: string } = {
    'Asia/Calcutta': 'IST', 'Asia/Kolkata': 'IST',
    'Africa/Lagos': 'WAT', 'Africa/Abuja': 'WAT',
    'Asia/Jakarta': 'WIB', 'Asia/Makassar': 'WITA',
    'America/Mexico_City': 'CST', 'America/New_York': 'EDT',
    'America/Chicago': 'CDT', 'America/Los_Angeles': 'PDT',
    'Europe/London': 'BST', 'Europe/Paris': 'CEST',
    'Asia/Dubai': 'GST', 'Asia/Singapore': 'SGT',
    'Asia/Tokyo': 'JST', 'Asia/Seoul': 'KST',
    'Australia/Sydney': 'AEST', 'America/Sao_Paulo': 'BRT',
    'Asia/Karachi': 'PKT', 'Asia/Dhaka': 'BST',
    'Africa/Johannesburg': 'SAST',
  };
  const tzLabel = tzMap[browserTz] || '';
  const formatted = date.toLocaleString('en-GB', {
    timeZone: browserTz, day: 'numeric', month: 'short',
    hour: '2-digit', minute: '2-digit', hour12: true,
  });
  return formatted + (tzLabel ? ' ' + tzLabel : '');
}

function useCountdown(kickoff: string) {
  const compute = useCallback(() => {
    const utcString = kickoff.endsWith('Z') ? kickoff : kickoff.replace(' ', 'T') + 'Z';
    const diff = new Date(utcString).getTime() - Date.now();
    if (diff <= 0) return { locked: true, label: '' };
    const totalSecs = Math.floor(diff / 1000);
    const h = Math.floor(totalSecs / 3600);
    const m = Math.floor((totalSecs % 3600) / 60);
    const s = totalSecs % 60;
    const label = h > 0 ? h + 'h ' + m + 'm ' + s + 's' : m > 0 ? m + 'm ' + s + 's' : s + 's';
    return { locked: false, label };
  }, [kickoff]);
  const [state, setState] = useState(compute);
  useEffect(() => {
    const tick = () => setState(compute());
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [compute]);
  return state;
}

function buildShareUrl({ match, pred, username, country }: {
  match: Match; pred: any; username: string; country: string;
}) {
  const params = new URLSearchParams();
  params.set('home', match.home_team);
  params.set('away', match.away_team);
  params.set('outcome', pred?.outcome || 'draw');
  if (pred?.predicted_home_score !== undefined && pred?.predicted_away_score !== undefined) {
    params.set('hs', String(pred.predicted_home_score));
    params.set('as', String(pred.predicted_away_score));
  }
  params.set('conf', String(pred?.confidence || 50));
  params.set('user', username);
  if (country) params.set('country', country);
  if (match.league) params.set('league', match.league);
  return 'https://flipseer.com/predict/share?' + params.toString();
}

// ── Team name + logo row ──
function TeamRow({ name, logo, align }: { name: string; logo: string | null; align: 'left' | 'right' }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexDirection: align === 'right' ? 'row-reverse' : 'row' }}>
      <div style={{ width: '28px', height: '28px', flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        {logo
          ? <img src={logo} alt={name} width={28} height={28} style={{ objectFit: 'contain' }} onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }} />
          : <span style={{ fontSize: '18px' }}>⚽</span>
        }
      </div>
      <span style={{ fontSize: '18px', fontWeight: 'bold' }}>{name}</span>
    </div>
  );
}

function GuestMatchCard({ match, comm, picked, onPick }: { match: Match; comm: CommunityStats | undefined; picked: string | undefined; onPick: (match: Match, outcome: string) => void }) {
  const { locked, label: timeLeft } = useCountdown(match.kickoff);
  const kickoffDate = formatKickoffLocal(match.kickoff);
  const getPct = (count: number, total: number) => total === 0 ? 0 : Math.round((count / total) * 100);
  const homePct = comm ? getPct(comm.home, comm.total) : 0;
  const drawPct = comm ? getPct(comm.draw, comm.total) : 0;
  const awayPct = comm ? getPct(comm.away, comm.total) : 0;
  return (
    <div style={{ backgroundColor: '#0D2B14', border: '1px solid #1A7A4A', borderRadius: '12px', padding: '20px', marginBottom: '16px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px', flexWrap: 'wrap', gap: '6px' }}>
        <span style={{ fontSize: '12px', color: '#6B7280' }}>{match.league} · {kickoffDate}</span>
        {!locked && timeLeft && (
          <span style={{ fontSize: '11px', backgroundColor: '#1C3A1A', color: '#F59E0B', padding: '2px 8px', borderRadius: '4px', fontWeight: 'bold' }}>
            ⏱ Locks in {timeLeft}
          </span>
        )}
      </div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
        <TeamRow name={match.home_team} logo={match.home_team_logo} align="left" />
        <span style={{ fontSize: '13px', color: '#6B7280' }}>vs</span>
        <TeamRow name={match.away_team} logo={match.away_team_logo} align="right" />
      </div>
      {comm && comm.total > 0 && (
        <div style={{ marginBottom: '16px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '6px', fontSize: '11px', color: '#6B7280' }}>
            <span>🌍 {comm.total} prediction{comm.total !== 1 ? 's' : ''}</span>
            <span>Community split</span>
          </div>
          <div style={{ display: 'flex', borderRadius: '6px', overflow: 'hidden', height: '8px', marginBottom: '6px' }}>
            {homePct > 0 && <div style={{ width: homePct + '%', backgroundColor: '#8B5CF6' }} />}
            {drawPct > 0 && <div style={{ width: drawPct + '%', backgroundColor: '#6B7280' }} />}
            {awayPct > 0 && <div style={{ width: awayPct + '%', backgroundColor: '#3B82F6' }} />}
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11px' }}>
            <span style={{ color: '#8B5CF6', fontWeight: 'bold' }}>{match.home_team} {homePct}%</span>
            <span style={{ color: '#6B7280' }}>Draw {drawPct}%</span>
            <span style={{ color: '#3B82F6', fontWeight: 'bold' }}>{match.away_team} {awayPct}%</span>
          </div>
        </div>
      )}
      <div style={{ display: 'flex', gap: '8px', marginBottom: '12px' }}>
        {[
          { value: 'home', label: match.home_team + ' Win' },
          { value: 'draw', label: 'Draw' },
          { value: 'away', label: match.away_team + ' Win' },
        ].map(({ value, label }) => (
          <button key={value} onClick={() => !locked && onPick(match, value)} disabled={locked}
            style={{ flex: 1, padding: '10px 4px', borderRadius: '8px', border: '1px solid ' + (picked === value ? '#8B5CF6' : '#1A7A4A'), backgroundColor: picked === value ? '#4C1D95' : 'transparent', color: picked === value ? 'white' : '#9CA3AF', fontSize: '12px', fontWeight: 'bold', cursor: locked ? 'not-allowed' : 'pointer' }}>
            {label}
          </button>
        ))}
      </div>
      <a href="/auth" style={{ display: 'block', width: '100%', padding: '12px', backgroundColor: '#8B5CF6', color: 'white', border: 'none', borderRadius: '8px', fontSize: '14px', fontWeight: 'bold', cursor: 'pointer', textAlign: 'center', textDecoration: 'none', boxSizing: 'border-box' }}>
        {picked ? 'Sign in free to lock your pick →' : 'Sign in free to predict →'}
      </a>
      {picked && (
        <p style={{ fontSize: '11px', color: '#6B7280', textAlign: 'center', margin: '8px 0 0' }}>
          Your pick is kept on this device and locks in when you sign in, if the match has not kicked off yet.
        </p>
      )}
    </div>
  );
}

function ComingSoon({ league }: { league: typeof LEAGUES[0] }) {
  const launch = league.key === 'ISL 2026/27' ? 'Launches October 10, 2026' : 'Launching soon';

  return (
    <div style={{ textAlign: 'center', padding: '60px 20px' }}>
      <div style={{ fontSize: '64px', marginBottom: '20px' }} dangerouslySetInnerHTML={{ __html: league.icon }} />
      <h2 style={{ fontFamily: 'Georgia, serif', fontSize: '28px', marginBottom: '12px', color: 'white' }}>{league.key}</h2>
      <div style={{ display: 'inline-block', backgroundColor: league.color + '20', border: '1px solid ' + league.color, borderRadius: '999px', padding: '6px 20px', marginBottom: '20px' }}>
        <span style={{ fontSize: '13px', color: league.color, fontWeight: 'bold' }}>⏳ {launch}</span>
      </div>
      <p style={{ color: '#9CA3AF', fontSize: '15px', lineHeight: '1.7', maxWidth: '400px', margin: '0 auto 32px' }}>
        Coming soon. Your prediction record continues across every competition.
      </p>
    </div>
  );
}

function MatchCard({
  match, pred, isSaved, isLoading, comm, username, country,
  onPredict, onConfidence, onScore, onSave,
}: {
  match: Match; pred: any; isSaved: boolean; isLoading: boolean;
  comm: CommunityStats | undefined; username: string; country: string;
  onPredict: (id: number, outcome: string) => void;
  onConfidence: (id: number, val: number) => void;
  onScore: (id: number, side: 'predicted_home_score' | 'predicted_away_score', val: number) => void;
  onSave: (id: number) => void;
}) {
  const { locked, label: timeLeft } = useCountdown(match.kickoff);
  const [shared, setShared] = useState(false);
  const kickoffDate = formatKickoffLocal(match.kickoff);
  const getPct = (count: number, total: number) => total === 0 ? 0 : Math.round((count / total) * 100);
  const homePct = comm ? getPct(comm.home, comm.total) : 0;
  const drawPct = comm ? getPct(comm.draw, comm.total) : 0;
  const awayPct = comm ? getPct(comm.away, comm.total) : 0;
  const homeVal = pred?.predicted_home_score ?? 0;
  const awayVal = pred?.predicted_away_score ?? 0;
  const pickLabel = pred?.outcome === 'home' ? match.home_team + ' Win'
    : pred?.outcome === 'away' ? match.away_team + ' Win' : 'Draw';
  const predictionShareUrl = buildShareUrl({ match, pred, username, country });
  const shareText = '⚽ I just predicted ' + match.home_team + ' vs ' + match.away_team
    + '\n🎯 ' + pickLabel + ' - ' + (pred?.confidence || 50) + '% confidence'
    + '\nThink you can call it better? -> ' + predictionShareUrl;
  const handleShare = async () => {
    if (!pred?.outcome) return;
    if (navigator.share) {
      try {
        await navigator.share({ title: 'My Flipseer Prediction', text: shareText, url: predictionShareUrl });
      } catch {
        return; // user closed the share sheet
      }
    } else {
      window.open('https://wa.me/?text=' + encodeURIComponent(shareText), '_blank');
    }
    setShared(true);
    setTimeout(() => setShared(false), 3000);
  };
  return (
    <div style={{ backgroundColor: '#0D2B14', border: '1px solid ' + (isSaved ? '#8B5CF6' : '#1A7A4A'), borderRadius: '12px', padding: '20px', marginBottom: '16px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px', flexWrap: 'wrap', gap: '6px' }}>
        <span style={{ fontSize: '12px', color: '#6B7280' }}>{match.league} · {kickoffDate}</span>
        <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
          {!locked && timeLeft && (
            <span style={{ fontSize: '11px', backgroundColor: '#1C3A1A', color: '#F59E0B', padding: '2px 8px', borderRadius: '4px', fontWeight: 'bold' }}>
              ⏱ Locks in {timeLeft}
            </span>
          )}
          {locked && <span style={{ fontSize: '11px', backgroundColor: '#7F1D1D', color: '#FCA5A5', padding: '2px 8px', borderRadius: '4px' }}>🔒 LOCKED</span>}
          {isSaved && !locked && <span style={{ fontSize: '11px', backgroundColor: '#4C1D95', color: '#C4B5FD', padding: '2px 8px', borderRadius: '4px' }}>✅ SAVED</span>}
        </div>
      </div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
        <TeamRow name={match.home_team} logo={match.home_team_logo} align="left" />
        <span style={{ fontSize: '13px', color: '#6B7280' }}>vs</span>
        <TeamRow name={match.away_team} logo={match.away_team_logo} align="right" />
      </div>
      {comm && comm.total > 0 && (
        <div style={{ marginBottom: '16px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '6px', fontSize: '11px', color: '#6B7280' }}>
            <span>🌍 {comm.total} prediction{comm.total !== 1 ? 's' : ''}</span>
            <span>Community split</span>
          </div>
          <div style={{ display: 'flex', borderRadius: '6px', overflow: 'hidden', height: '8px', marginBottom: '6px' }}>
            {homePct > 0 && <div style={{ width: homePct + '%', backgroundColor: '#8B5CF6' }} />}
            {drawPct > 0 && <div style={{ width: drawPct + '%', backgroundColor: '#6B7280' }} />}
            {awayPct > 0 && <div style={{ width: awayPct + '%', backgroundColor: '#3B82F6' }} />}
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11px' }}>
            <span style={{ color: '#8B5CF6', fontWeight: 'bold' }}>{match.home_team} {homePct}%</span>
            <span style={{ color: '#6B7280' }}>Draw {drawPct}%</span>
            <span style={{ color: '#3B82F6', fontWeight: 'bold' }}>{match.away_team} {awayPct}%</span>
          </div>
        </div>
      )}
      {!locked && (
        <>
          <div style={{ display: 'flex', gap: '8px', marginBottom: '16px' }}>
            {[
              { value: 'home', label: match.home_team + ' Win' },
              { value: 'draw', label: 'Draw' },
              { value: 'away', label: match.away_team + ' Win' },
            ].map(({ value, label }) => (
              <button key={value} onClick={() => onPredict(match.id, value)}
                style={{ flex: 1, padding: '10px 4px', borderRadius: '8px', border: '1px solid ' + (pred?.outcome === value ? '#8B5CF6' : '#1A7A4A'), backgroundColor: pred?.outcome === value ? '#4C1D95' : 'transparent', color: pred?.outcome === value ? 'white' : '#9CA3AF', cursor: 'pointer', fontSize: '12px', fontWeight: 'bold' }}>
                {label}
              </button>
            ))}
          </div>
          {pred?.outcome && (
            <div style={{ marginBottom: '16px', backgroundColor: '#0D1F0F', borderRadius: '8px', padding: '12px' }}>
              <p style={{ fontSize: '12px', color: '#9CA3AF', marginBottom: '10px', textAlign: 'center' }}>
                🎯 Exact Score <span style={{ color: '#8B5CF6', fontSize: '11px' }}>(+55 pts if correct!)</span>
              </p>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '16px' }}>
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '4px' }}>
                  <span style={{ fontSize: '11px', color: '#9CA3AF' }}>{match.home_team}</span>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <button onClick={() => onScore(match.id, 'predicted_home_score', homeVal - 1)} style={{ width: '28px', height: '28px', borderRadius: '50%', border: '1px solid #8B5CF6', backgroundColor: 'transparent', color: 'white', cursor: 'pointer', fontSize: '16px' }}>-</button>
                    <span style={{ fontSize: '28px', fontWeight: 'bold', minWidth: '32px', textAlign: 'center' }}>{homeVal}</span>
                    <button onClick={() => onScore(match.id, 'predicted_home_score', homeVal + 1)} style={{ width: '28px', height: '28px', borderRadius: '50%', border: '1px solid #8B5CF6', backgroundColor: 'transparent', color: 'white', cursor: 'pointer', fontSize: '16px' }}>+</button>
                  </div>
                </div>
                <span style={{ fontSize: '24px', fontWeight: 'bold', color: '#6B7280', marginTop: '16px' }}>:</span>
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '4px' }}>
                  <span style={{ fontSize: '11px', color: '#9CA3AF' }}>{match.away_team}</span>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <button onClick={() => onScore(match.id, 'predicted_away_score', awayVal - 1)} style={{ width: '28px', height: '28px', borderRadius: '50%', border: '1px solid #8B5CF6', backgroundColor: 'transparent', color: 'white', cursor: 'pointer', fontSize: '16px' }}>-</button>
                    <span style={{ fontSize: '28px', fontWeight: 'bold', minWidth: '32px', textAlign: 'center' }}>{awayVal}</span>
                    <button onClick={() => onScore(match.id, 'predicted_away_score', awayVal + 1)} style={{ width: '28px', height: '28px', borderRadius: '50%', border: '1px solid #8B5CF6', backgroundColor: 'transparent', color: 'white', cursor: 'pointer', fontSize: '16px' }}>+</button>
                  </div>
                </div>
              </div>
            </div>
          )}
          {pred?.outcome && (
            <div style={{ marginBottom: '16px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '6px' }}>
                <span style={{ fontSize: '12px', color: '#9CA3AF' }}>Confidence</span>
                <span style={{ fontSize: '12px', fontWeight: 'bold', color: '#8B5CF6' }}>{pred.confidence}%</span>
              </div>
              <input type="range" min="1" max="100" value={pred.confidence}
                onChange={(e) => onConfidence(match.id, parseInt(e.target.value))}
                style={{ width: '100%', accentColor: '#8B5CF6' }} />
            </div>
          )}
          {pred?.outcome && comm && comm.total > 0 && (
            <div style={{ marginBottom: '12px', backgroundColor: '#0D1F0F', borderRadius: '8px', padding: '10px', textAlign: 'center' }}>
              <span style={{ fontSize: '12px', color: '#9CA3AF' }}>
                👥 You agree with{' '}
                <span style={{ color: '#8B5CF6', fontWeight: 'bold' }}>
                  {pred.outcome === 'home' ? homePct : pred.outcome === 'draw' ? drawPct : awayPct}%
                </span>
                {' '}of forecasters
                {(pred.outcome === 'home' ? homePct : pred.outcome === 'draw' ? drawPct : awayPct) < 30 && (
                  <span style={{ color: '#F59E0B' }}> · 🦁 Brave call!</span>
                )}
              </span>
            </div>
          )}
          {pred?.outcome && (
            <button onClick={() => onSave(match.id)} disabled={isLoading}
              style={{ width: '100%', padding: '12px', backgroundColor: '#8B5CF6', color: 'white', border: 'none', borderRadius: '8px', fontSize: '14px', fontWeight: 'bold', cursor: isLoading ? 'not-allowed' : 'pointer', opacity: isLoading ? 0.7 : 1 }}>
              {isLoading ? 'Saving...' : isSaved ? 'Update Prediction' : 'Lock In Prediction'}
            </button>
          )}
        </>
      )}
      {locked && (
        <div style={{ backgroundColor: '#1A1A2E', padding: '12px', borderRadius: '8px', border: '1px solid #2D1B69' }}>
          {pred?.outcome ? (
            <div>
              <div style={{ textAlign: 'center', marginBottom: '10px' }}>
                <span style={{ fontSize: '13px', color: '#C4B5FD' }}>
                  Your pick: <strong>{pred.outcome === 'home' ? match.home_team : pred.outcome === 'away' ? match.away_team : 'Draw'}</strong>
                  {pred.predicted_home_score !== undefined && <span> · Score: <strong>{pred.predicted_home_score}-{pred.predicted_away_score}</strong></span>}
                  {' '}· {pred.confidence}% confidence
                </span>
              </div>
              <div style={{ display: 'flex', gap: '8px' }}>
                <button onClick={handleShare} style={{ flex: 1, padding: '8px', backgroundColor: '#4C1D95', color: 'white', border: 'none', borderRadius: '6px', fontSize: '12px', fontWeight: 'bold', cursor: 'pointer' }}>
                  {shared ? 'Shared!' : 'Share'}
                </button>
                <a href={'https://wa.me/?text=' + encodeURIComponent(shareText)} target="_blank" rel="noopener noreferrer"
                  style={{ flex: 1, padding: '8px', backgroundColor: '#25D366', color: 'white', borderRadius: '6px', fontSize: '12px', fontWeight: 'bold', textDecoration: 'none', textAlign: 'center' }}>
                  WhatsApp
                </a>
              </div>
            </div>
          ) : (
            <span style={{ fontSize: '13px', color: '#6B7280', display: 'block', textAlign: 'center' }}>🔒 Predictions closed</span>
          )}
        </div>
      )}
      {isSaved && !locked && pred?.outcome && (
        <div style={{ marginTop: '10px', display: 'flex', gap: '8px' }}>
          <button onClick={handleShare} style={{ flex: 1, padding: '8px', backgroundColor: 'transparent', color: '#8B5CF6', border: '1px solid #8B5CF6', borderRadius: '6px', fontSize: '12px', fontWeight: 'bold', cursor: 'pointer' }}>
            {shared ? 'Shared!' : 'Share Prediction'}
          </button>
          <a href={'https://wa.me/?text=' + encodeURIComponent(shareText)} target="_blank" rel="noopener noreferrer"
            style={{ flex: 1, padding: '8px', backgroundColor: '#25D366', color: 'white', borderRadius: '6px', fontSize: '12px', fontWeight: 'bold', textDecoration: 'none', textAlign: 'center' }}>
            WhatsApp
          </a>
        </div>
      )}
    </div>
  );
}

export default function Predict() {
  const [user, setUser] = useState<any>(null);
  const [username, setUsername] = useState('forecaster');
  const [country, setCountry] = useState('');
  const [activeLeague, setActiveLeague] = useState('EPL 2026/27');
  const [matches, setMatches] = useState<Match[]>([]);
  const [matchesLoading, setMatchesLoading] = useState(true);
  const [predictions, setPredictions] = useState<{ [key: number]: any }>({});
  const [saved, setSaved] = useState<{ [key: number]: boolean }>({});
  const [loading, setLoading] = useState<{ [key: number]: boolean }>({});
  const [community, setCommunity] = useState<{ [key: number]: CommunityStats }>({});
  const [dailyUsed, setDailyUsed] = useState(0);
  const [leagueUsed, setLeagueUsed] = useState<{ [key: string]: number }>({});
  const [lifetimePredictionCount, setLifetimePredictionCount] = useState<number | null>(null);
  const [showChallenge, setShowChallenge] = useState(false);
  const [lastPrediction, setLastPrediction] = useState<{ match: string; outcome: string; leagueCode: string } | null>(null);
  const [showAllMatches, setShowAllMatches] = useState(false);
  const [nationShare, setNationShare] = useState<{ matchName: string; points: number } | null>(null);
  const [showLeaguePrompt, setShowLeaguePrompt] = useState(false);
  const signupTracked = useRef(false);
  const [authChecked, setAuthChecked] = useState(false);
  const [guestPick, setGuestPick] = useState<{ matchId: number; outcome: string } | null>(null);
  const [guestRestored, setGuestRestored] = useState('');
  const DAILY_LIMIT = 40;

  // Guests can choose a result before signing in. It is kept in this browser and locked in after sign-in.
  const handleGuestPick = (match: Match, outcome: string) => {
    setGuestPick({ matchId: match.id, outcome });
    try {
      localStorage.setItem('flipseer_guest_pick', JSON.stringify({
        matchId: match.id,
        outcome,
        competition: match.competition,
        label: match.home_team + ' vs ' + match.away_team,
        at: Date.now(),
      }));
    } catch (_) {}
  };

  useEffect(() => {
    try {
      const raw = localStorage.getItem('flipseer_guest_pick');
      if (!raw) return;
      const g = JSON.parse(raw);
      if (g && g.matchId && ['home', 'draw', 'away'].includes(g.outcome) && Date.now() - (g.at || 0) < 24 * 3600 * 1000) {
        setGuestPick({ matchId: g.matchId, outcome: g.outcome });
      }
    } catch (_) {}
  }, []);

  // Community split only for the matches on screen (was: every prediction, capped at 1000 rows)
  const loadCommunity = async (matchIds: number[]) => {
    if (!matchIds.length) return;
    const { data } = await supabase.from('predictions').select('match_id, predicted_outcome').in('match_id', matchIds);
    if (!data) return;
    const stats: { [key: number]: CommunityStats } = {};
    data.forEach((p: any) => {
      if (!stats[p.match_id]) stats[p.match_id] = { home: 0, draw: 0, away: 0, total: 0 };
      stats[p.match_id][p.predicted_outcome as 'home' | 'draw' | 'away']++;
      stats[p.match_id].total++;
    });
    setCommunity(prev => ({ ...prev, ...stats }));
  };

  useEffect(() => {
    if (!signupTracked.current) {
      const params = new URLSearchParams(window.location.search);
      if (params.get('new_user') === '1') {
        signupTracked.current = true;
        trackSignup('email');
        const cleanUrl = window.location.pathname + '?welcome=1';
        window.history.replaceState({}, '', cleanUrl);
      }
    }
  }, []);

  useEffect(() => {
    const init = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      setAuthChecked(true);
      setMatchesLoading(true);
      const startKey = leagueFromParam(new URLSearchParams(window.location.search).get('league')) || 'EPL 2026/27';
      if (startKey !== 'EPL 2026/27') setActiveLeague(startKey);
      const matchRes = await supabase.from('matches')
        .select('id, api_id, home_team, away_team, home_team_logo, away_team_logo, kickoff, status, league, competition')
        .in('status', ['upcoming'])
        .eq('competition', startKey)
        .order('kickoff', { ascending: true });
      const startMatches = matchRes.data || [];
      setMatches(startMatches);
      setMatchesLoading(false);
      loadCommunity(startMatches.map((m: any) => m.id));
      if (session) {
        setUser(session.user);
        const [profileRes, predRes] = await Promise.all([
          supabase.from('profiles').select('username, country, prediction_count').eq('id', session.user.id).single(),
          supabase.from('predictions').select('*').eq('user_id', session.user.id),
        ]);
        if (profileRes.data?.username) setUsername(profileRes.data.username);
        if (profileRes.data?.country) setCountry(profileRes.data.country);
        setLifetimePredictionCount(profileRes.data?.prediction_count ?? 0);
        const predData = predRes.data;
        if (predData) {
          const existing: any = {};
          const savedMap: any = {};
          const todayStart = new Date();
          todayStart.setHours(0, 0, 0, 0);
          let todayCount = 0;
          predData.forEach((p: any) => {
            existing[p.match_id] = {
              outcome: p.predicted_outcome,
              confidence: p.confidence_pct,
              predicted_home_score: p.predicted_home_score ?? undefined,
              predicted_away_score: p.predicted_away_score ?? undefined,
            };
            savedMap[p.match_id] = true;
            if (new Date(p.created_at) >= todayStart) todayCount++;
          });
          setPredictions(existing);
          setSaved(savedMap);
          setDailyUsed(todayCount);
        }
        // A pick chosen before sign-in is locked in now (the server still rejects it if the match has kicked off)
        try {
          const raw = localStorage.getItem('flipseer_guest_pick');
          if (raw) {
            localStorage.removeItem('flipseer_guest_pick');
            const g = JSON.parse(raw);
            const fresh = g && g.matchId && ['home', 'draw', 'away'].includes(g.outcome) && Date.now() - (g.at || 0) < 24 * 3600 * 1000;
            const already = (predData || []).some((p: any) => p.match_id === g.matchId);
            if (fresh && !already) {
              const r = await fetch('/api/predict', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + session.access_token },
                body: JSON.stringify({ match_id: g.matchId, predicted_outcome: g.outcome, confidence_pct: 50, predicted_home_score: null, predicted_away_score: null }),
              });
              if (r.ok) {
                const before = profileRes.data?.prediction_count ?? 0;
                setSaved(prev => ({ ...prev, [g.matchId]: true }));
                setPredictions(prev => ({ ...prev, [g.matchId]: { outcome: g.outcome, confidence: 50 } }));
                setDailyUsed(d => d + 1);
                setLifetimePredictionCount(before + 1);
                setGuestPick(null);
                setGuestRestored('Your pick for ' + g.label + ' is locked in.');
                try { window.dispatchEvent(new Event('flipseer:prediction-saved')); } catch (_) {}
                trackPredictionCreated({ competition: g.competition || '', match_id: String(g.matchId), home_team: '', away_team: '' });
                if (before === 0) setTimeout(() => setShowLeaguePrompt(true), 1500);
              }
            }
          }
        } catch (_) {}
      }
    };
    init();
  }, []);

  const handleLeagueChange = async (leagueKey: string) => {
    setActiveLeague(leagueKey);
    const league = LEAGUES.find(l => l.key === leagueKey);
    if (!league?.active) return;
    setMatchesLoading(true);
    const { data } = await supabase.from('matches')
      .select('id, api_id, home_team, away_team, home_team_logo, away_team_logo, kickoff, status, league, competition')
      .in('status', ['upcoming'])
      .eq('competition', leagueKey)
      .order('kickoff', { ascending: true });
    setMatches(data || []);
    setMatchesLoading(false);
    loadCommunity((data || []).map((m: any) => m.id));
  };

  const handlePredict = (matchId: number, outcome: string) => {
    setPredictions(prev => ({
      ...prev,
      [matchId]: { outcome, confidence: prev[matchId]?.confidence || 50, predicted_home_score: prev[matchId]?.predicted_home_score, predicted_away_score: prev[matchId]?.predicted_away_score },
    }));
  };
  const handleConfidence = (matchId: number, confidence: number) => {
    setPredictions(prev => ({ ...prev, [matchId]: { ...prev[matchId], confidence } }));
  };
  const handleScore = (matchId: number, side: 'predicted_home_score' | 'predicted_away_score', value: number) => {
    setPredictions(prev => ({ ...prev, [matchId]: { ...prev[matchId], [side]: Math.max(0, Math.min(20, value)) } }));
  };

  const handleSave = async (matchId: number) => {
    if (!user || !predictions[matchId]?.outcome) return;
    const isUpdate = saved[matchId];
    if (!isUpdate && dailyUsed >= DAILY_LIMIT) {
      alert('Daily limit reached! You can make ' + DAILY_LIMIT + ' new predictions per day. Come back tomorrow!');
      return;
    }
    setLoading(prev => ({ ...prev, [matchId]: true }));
    const { data: { session } } = await supabase.auth.getSession();
    const res = await fetch('/api/predict', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + session?.access_token },
      body: JSON.stringify({
        match_id: matchId,
        predicted_outcome: predictions[matchId].outcome,
        confidence_pct: predictions[matchId].confidence,
        predicted_home_score: predictions[matchId].predicted_home_score ?? null,
        predicted_away_score: predictions[matchId].predicted_away_score ?? null,
      }),
    });
    const data = await res.json();
    setLoading(prev => ({ ...prev, [matchId]: false }));
    if (res.status === 429) { alert(data.error); return; }
    if (res.ok) {
      setSaved(prev => ({ ...prev, [matchId]: true }));
      if (!isUpdate) {
        try { window.dispatchEvent(new Event('flipseer:prediction-saved')); } catch (_) {}
        setDailyUsed(prev => prev + 1);
        setLeagueUsed(prev => ({ ...prev, [activeLeague]: (prev[activeLeague] || 0) + 1 }));
        const totalPreds = (lifetimePredictionCount || 0) + 1;
        setLifetimePredictionCount(totalPreds);
        const matchData = matches.find((m: any) => m.id === matchId);
        trackPredictionCreated({
          competition: activeLeague,
          match_id: String(matchId),
          home_team: matchData?.home_team || '',
          away_team: matchData?.away_team || '',
        });
        if (totalPreds > 1) {
          trackRepeatPrediction({});
        }
        if (totalPreds === 1) {
          setTimeout(() => setShowLeaguePrompt(true), 1500);
        }
        if (totalPreds % 3 === 0 || totalPreds === 1) {
          const matchData = matches.find((m: any) => m.id === matchId);
          const outcomeLabel = predictions[matchId]?.outcome === 'home' ? matchData?.home_team
            : predictions[matchId]?.outcome === 'away' ? matchData?.away_team : 'Draw';
          setLastPrediction({ match: matchData ? matchData.home_team + ' vs ' + matchData.away_team : 'this match', outcome: outcomeLabel || 'their pick', leagueCode: '' });
          setTimeout(() => setShowChallenge(true), 800);
        }
      }
      if (isUpdate) {
        // changed pick: reload this match's split instead of adding another vote locally
        loadCommunity([matchId]);
      } else {
        setCommunity(prev => {
          const old = prev[matchId] || { home: 0, draw: 0, away: 0, total: 0 };
          const outcome = predictions[matchId].outcome as 'home' | 'draw' | 'away';
          return { ...prev, [matchId]: { ...old, [outcome]: old[outcome] + 1, total: old.total + 1 } };
        });
      }
      const match = matches.find(m => m.id === matchId);
      if (match && country && !isUpdate) {
        setTimeout(() => { setNationShare({ matchName: match.home_team + ' vs ' + match.away_team, points: 10 }); }, 800);
      }
    } else {
      alert(data.error || 'Failed to save prediction. Please try again.');
    }
  };

  const activeLeagueData = LEAGUES.find(l => l.key === activeLeague) || LEAGUES[0];

  return (
    <main style={{ backgroundColor: '#0D1F0F', minHeight: '100vh', fontFamily: 'Arial, sans-serif', color: 'white' }}>
      <section style={{ textAlign: 'center', padding: '32px 20px 0' }}>
        <h1 style={{ fontFamily: 'Georgia, serif', fontSize: '28px', marginBottom: '6px' }}>
          ⚽ Make Your First Prediction
        </h1>
        <p style={{ color: '#6B7280', fontSize: '13px', marginBottom: '16px' }}>
          Lock in your call before kickoff. Permanent record. Free forever.
        </p>
      </section>

      <div style={{ maxWidth: '700px', margin: '0 auto', padding: '0 20px 16px' }}>
        <div style={{ display: 'flex', gap: '8px', overflowX: 'auto', paddingBottom: '4px' }}>
          {LEAGUES.map((league) => (
            <button key={league.key} onClick={() => handleLeagueChange(league.key)}
              style={{ flexShrink: 0, display: 'flex', alignItems: 'center', gap: '6px', padding: '10px 16px', borderRadius: '10px', border: '2px solid ' + (activeLeague === league.key ? league.color : '#1A3A1A'), backgroundColor: activeLeague === league.key ? league.color + '20' : '#0D2B14', color: activeLeague === league.key ? league.color : '#8895A3', cursor: 'pointer', fontSize: '13px', fontWeight: activeLeague === league.key ? 'bold' : 'normal', transition: 'all 0.2s' }}>
              <span dangerouslySetInnerHTML={{ __html: league.icon }} />
              {league.label}
              {!league.active && (
                <span style={{ fontSize: '9px', backgroundColor: '#1A3A1A', color: '#6B7280', padding: '2px 7px', borderRadius: '999px', marginLeft: '4px' }}>
                  SOON
                </span>
              )}
            </button>
          ))}
        </div>
      </div>

      {!user && authChecked && activeLeagueData.active && (
        <div style={{ maxWidth: '700px', margin: '0 auto', padding: '0 20px 16px' }}>
          <div style={{ background: 'linear-gradient(135deg, #1A0B2E, #2D1B69)', border: '2px solid #8B5CF6', borderRadius: '14px', padding: '16px 20px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
            <div>
              <div style={{ fontSize: '14px', fontWeight: 'bold', color: 'white', marginBottom: '4px' }}>
                ⚽ EPL · UCL · FA Cup · Liga 1 · Ghana PL · ISL — all live now
              </div>
              <div style={{ fontSize: '12px', color: '#9CA3AF' }}>
                Sign in free. Predict before kickoff. Build your permanent Football Reputation.
              </div>
            </div>
            <a href="/auth" style={{ backgroundColor: '#8B5CF6', color: 'white', padding: '10px 20px', borderRadius: '8px', textDecoration: 'none', fontSize: '13px', fontWeight: 'bold', whiteSpace: 'nowrap' }}>
              Sign in free →
            </a>
          </div>
        </div>
      )}

      {user && guestRestored && (
        <div style={{ maxWidth: '700px', margin: '0 auto', padding: '0 20px 16px' }}>
          <div style={{ backgroundColor: 'rgba(46,158,94,0.12)', border: '1px solid #2E9E5E', borderRadius: '10px', padding: '12px 16px', fontSize: '13px', color: '#D1FAE5', textAlign: 'center' }}>
            ✅ {guestRestored}
          </div>
        </div>
      )}

      {user && activeLeagueData.active && (
        <section style={{ textAlign: 'center', padding: '0 20px 16px' }}>
          {(() => {
            const used = leagueUsed[activeLeague] || 0;
            const leagueRemaining = Math.max(0, 10 - used);
            const color = activeLeagueData.color;
            return (
              <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', backgroundColor: leagueRemaining === 0 ? 'rgba(239,68,68,0.1)' : 'rgba(139,92,246,0.1)', border: '1px solid ' + (leagueRemaining === 0 ? '#EF4444' : color), borderRadius: '999px', padding: '6px 16px', marginBottom: '8px' }}>
                <span style={{ fontSize: '13px', color: leagueRemaining === 0 ? '#EF4444' : color, fontWeight: 'bold' }}>
                  {leagueRemaining === 0 ? activeLeague + ' limit reached — come back tomorrow!' : used + '/10 ' + activeLeague + ' predictions today · ' + leagueRemaining + ' remaining'}
                </span>
              </div>
            );
          })()}
          {username !== 'forecaster' && (
            <div><a href={'/u/' + username} style={{ color: '#8B5CF6', fontSize: '13px', textDecoration: 'none' }}>View your profile →</a></div>
          )}
        </section>
      )}

      <section style={{ maxWidth: '700px', margin: '0 auto', padding: '0 20px 40px' }}>
        {!activeLeagueData.active ? (
          <ComingSoon league={activeLeagueData} />
        ) : matchesLoading ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {[1,2,3].map(i => (
              <div key={i} style={{ backgroundColor: '#0D2B14', border: '1px solid #1A3A1A', borderRadius: '12px', padding: '20px', animation: 'shimmer 1.5s ease-in-out infinite' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '14px' }}>
                  <div style={{ height: '10px', width: '120px', backgroundColor: '#1A3A1A', borderRadius: '4px' }} />
                  <div style={{ height: '10px', width: '60px', backgroundColor: '#1A3A1A', borderRadius: '4px' }} />
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                  <div style={{ height: '18px', width: '100px', backgroundColor: '#1A3A1A', borderRadius: '4px' }} />
                  <div style={{ height: '12px', width: '20px', backgroundColor: '#1A3A1A', borderRadius: '4px' }} />
                  <div style={{ height: '18px', width: '100px', backgroundColor: '#1A3A1A', borderRadius: '4px' }} />
                </div>
                <div style={{ display: 'flex', gap: '8px' }}>
                  {[1,2,3].map(j => <div key={j} style={{ flex: 1, height: '36px', backgroundColor: '#1A3A1A', borderRadius: '8px' }} />)}
                </div>
              </div>
            ))}
          </div>
        ) : matches.length === 0 ? (
          <div style={{ textAlign: 'center', color: '#6B7280', padding: '60px', backgroundColor: '#0D2B14', borderRadius: '12px' }}>
            <div style={{ fontSize: '40px', marginBottom: '12px' }}>📅</div>
            <p style={{ marginBottom: '8px' }}>No upcoming {activeLeague} matches right now.</p>
            <p style={{ fontSize: '12px', color: '#8895A3' }}>Check back soon — new matches are added automatically.</p>
          </div>
        ) : !user ? (
          <>
            {matches.map((match) => (
              <GuestMatchCard key={match.id} match={match} comm={community[match.id]} picked={guestPick && guestPick.matchId === match.id ? guestPick.outcome : undefined} onPick={handleGuestPick} />
            ))}
            <div style={{ textAlign: 'center', padding: '24px 0' }}>
              <a href="/auth" style={{ display: 'inline-block', backgroundColor: '#8B5CF6', color: 'white', padding: '14px 32px', borderRadius: '10px', textDecoration: 'none', fontSize: '15px', fontWeight: 'bold', boxShadow: '0 0 24px rgba(139,92,246,0.3)' }}>
                Sign in free to predict →
              </a>
              <p style={{ fontSize: '12px', color: '#4B5563', marginTop: '8px' }}>Free forever · No betting · No card required</p>
            </div>
          </>
        ) : (
          (() => {
            const isBrandNewUser = lifetimePredictionCount === 0 && username !== 'forecaster';
            const visibleMatches = (isBrandNewUser && !showAllMatches) ? matches.slice(0, 1) : matches;
            return (
              <>
                {isBrandNewUser && !showAllMatches && (
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10, padding: '10px 16px', backgroundColor: 'rgba(139,92,246,0.1)', border: '1px solid rgba(139,92,246,0.3)', borderRadius: 8 }}>
                    <span style={{ fontSize: 18 }}>⚽</span>
                    <span style={{ fontSize: 13, color: '#8B5CF6', fontWeight: 700 }}>YOUR FIRST PREDICTION — pick a match, your record begins</span>
                  </div>
                )}
                {visibleMatches.map((match) => (
                  <MatchCard key={match.id} match={match} pred={predictions[match.id]} isSaved={saved[match.id] ?? false} isLoading={loading[match.id] ?? false} comm={community[match.id]} username={username} country={country} onPredict={handlePredict} onConfidence={handleConfidence} onScore={handleScore} onSave={handleSave} />
                ))}
                {isBrandNewUser && !showAllMatches && matches.length > 1 && (
                  <button onClick={() => setShowAllMatches(true)} style={{ width: '100%', marginTop: 8, padding: '12px', backgroundColor: 'transparent', border: '1px dashed #2D1B69', borderRadius: 10, color: '#6B7280', fontSize: 13, cursor: 'pointer', fontWeight: 600 }}>
                    Show all {matches.length} matches →
                  </button>
                )}
              </>
            );
          })()
        )}
      </section>

      {nationShare && country && (
        <NationShareCard country={country} pointsJustEarned={nationShare.points} matchName={nationShare.matchName} onClose={() => setNationShare(null)} />
      )}
      {showLeaguePrompt && user && (
        <LeagueJoinPrompt
          userId={user.id}
          username={username}
          onDone={() => setShowLeaguePrompt(false)}
        />
      )}
    </main>
  );
}
