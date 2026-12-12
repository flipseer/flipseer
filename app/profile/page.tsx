'use client';
import { useState, useEffect } from 'react';
import { createClient } from '@/lib/supabase-browser';
const supabase = createClient();
const COUNTRIES = [
  { code: 'IN', label: '&#x1F1EE;&#x1F1F3; India' },
  { code: 'ID', label: '&#x1F1EE;&#x1F1E9; Indonesia' },
  { code: 'NG', label: '&#x1F1F3;&#x1F1EC; Nigeria' },
  { code: 'BR', label: '&#x1F1E7;&#x1F1F7; Brazil' },
  { code: 'AR', label: '&#x1F1E6;&#x1F1F7; Argentina' },
  { code: 'GB', label: '&#x1F3F4; England' },
  { code: 'US', label: '&#x1F1FA;&#x1F1F8; USA' },
  { code: 'DE', label: '&#x1F1E9;&#x1F1EA; Germany' },
  { code: 'FR', label: '&#x1F1EB;&#x1F1F7; France' },
  { code: 'ES', label: '&#x1F1EA;&#x1F1F8; Spain' },
  { code: 'PT', label: '&#x1F1F5;&#x1F1F9; Portugal' },
  { code: 'IT', label: '&#x1F1EE;&#x1F1F9; Italy' },
  { code: 'MX', label: '&#x1F1F2;&#x1F1FD; Mexico' },
  { code: 'NL', label: '&#x1F1F3;&#x1F1F1; Netherlands' },
  { code: 'TR', label: '&#x1F1F9;&#x1F1F7; Turkey' },
  { code: 'SA', label: '&#x1F1F8;&#x1F1E6; Saudi Arabia' },
  { code: 'MA', label: '&#x1F1F2;&#x1F1E6; Morocco' },
  { code: 'JP', label: '&#x1F1EF;&#x1F1F5; Japan' },
  { code: 'KR', label: '&#x1F1F0;&#x1F1F7; South Korea' },
  { code: 'CO', label: '&#x1F1E8;&#x1F1F4; Colombia' },
  { code: 'GH', label: '&#x1F1EC;&#x1F1ED; Ghana' },
  { code: 'ZA', label: '&#x1F1FF;&#x1F1E6; South Africa' },
  { code: 'EG', label: '&#x1F1EA;&#x1F1EC; Egypt' },
  { code: 'PK', label: '&#x1F1F5;&#x1F1F0; Pakistan' },
  { code: 'BD', label: '&#x1F1E7;&#x1F1E9; Bangladesh' },
  { code: 'AU', label: '&#x1F1E6;&#x1F1FA; Australia' },
  { code: 'CA', label: '&#x1F1E8;&#x1F1E6; Canada' },
  { code: 'UZ', label: '&#x1F1FA;&#x1F1FF; Uzbekistan' },
  { code: 'HR', label: '&#x1F1ED;&#x1F1F7; Croatia' },
  { code: 'SE', label: '&#x1F1F8;&#x1F1EA; Sweden' },
  { code: 'NO', label: '&#x1F1F3;&#x1F1F4; Norway' },
  { code: 'OTHER', label: '&#x1F30D; Other' },
];
const COMPETITION_TABS = [
  { key: 'all', label: 'All', icon: '&#x26BD;' },
  { key: 'EPL 2026/27', label: 'EPL', icon: '&#x1F3F4;' },
  { key: 'UCL 2026/27', label: 'UCL', icon: '&#x2B50;' },
  { key: 'FA Cup 2026/27', label: 'FA Cup', icon: '&#x1F3C6;' },
  { key: 'Liga 1 2026/27', label: 'Liga 1', icon: '&#x1F1EE;&#x1F1E9;' },
  { key: 'ISL 2026/27', label: 'ISL', icon: '&#x1F1EE;&#x1F1F3;' },
  { key: 'NPFL 2026/27', label: 'NPFL', icon: '&#x1F1F3;&#x1F1EC;' },
  { key: 'Ghana PL 2026/27', label: 'Ghana PL', icon: '&#x1F1EC;&#x1F1ED;' },
  { key: 'World Cup 2026 (Archive)', label: 'World Cup', icon: '&#x1F3C6;' },
];
const UPCOMING_COMPETITIONS = [
  { name: 'EPL 2026/27', icon: '&#x1F3F4;', date: 'LIVE', color: '#8B5CF6' },
  { name: 'UCL 2026/27', icon: '&#x2B50;', date: 'LIVE', color: '#A78BFA' },
  { name: 'FA Cup 2026/27', icon: '&#x1F3C6;', date: 'Jan 2027', color: '#DC2626' },
  { name: 'Liga 1 2026/27', icon: '&#x1F1EE;&#x1F1E9;', date: 'LIVE', color: '#EF4444' },
  { name: 'Ghana PL 2026/27', icon: '&#x1F1EC;&#x1F1ED;', date: 'LIVE', color: '#F59E0B' },
  { name: 'NPFL 2026/27', icon: '&#x1F1F3;&#x1F1EC;', date: 'Jan 2027', color: '#2E9E5E' },
  { name: 'ISL 2026/27', icon: '&#x1F1EE;&#x1F1F3;', date: 'LIVE', color: '#F59E0B' },
];
const BADGE_COLORS: { [key: string]: string } = {
  score_master: '#3B82F6',
  upset_king: '#8B5CF6',
  match_hero: '#F59E0B',
  bold_caller: '#EF4444',
  hot_streak_5: '#FB923C',
  hot_streak_7: '#F59E0B',
  hot_streak_10: '#EF4444',
  founding_forecaster: '#F59E0B',
  epl_founding_forecaster: '#8B5CF6',
};
// Share-card label and hashtags per competition (was: EPL or "World Cup" for everything else)
const COMP_SHARE: { [key: string]: { label: string; tags: string } } = {
  'EPL 2026/27':      { label: 'Premier League 2026/27',       tags: '#PremierLeague #EPL #Flipseer' },
  'UCL 2026/27':      { label: 'Champions League 2026/27',     tags: '#UCL #ChampionsLeague #Flipseer' },
  'FA Cup 2026/27':   { label: 'FA Cup 2026/27',               tags: '#FACup #Flipseer' },
  'Liga 1 2026/27':   { label: 'Liga 1 Indonesia 2026/27',     tags: '#Liga1 #Flipseer' },
  'ISL 2026/27':      { label: 'Indian Super League 2026/27',  tags: '#ISL #IndianSuperLeague #Flipseer' },
  'Ghana PL 2026/27': { label: 'Ghana Premier League 2026/27', tags: '#GhanaPL #Flipseer' },
  'NPFL 2026/27':     { label: 'NPFL 2026/27',                 tags: '#NPFL #Flipseer' },
  'World Cup 2026 (Archive)': { label: 'FIFA World Cup 2026',  tags: '#WorldCup2026 #Flipseer' },
};

// ── SHARE CARD MODAL ──
function ShareCard({ prediction, matchName, username, onClose }: {
  prediction: any; matchName: string; username: string; onClose: () => void;
}) {
  const parts = matchName.split(' vs ');
  const home = parts[0] || 'Home';
  const away = parts[1] || 'Away';
  const outcomeLabel = prediction.predicted_outcome === 'home' ? home
    : prediction.predicted_outcome === 'away' ? away : 'Draw';
  const hasResult = prediction.points_earned !== null;
  const won = prediction.points_earned > 0;
  const profileUrl = 'https://flipseer.com/u/' + username;
  const isEPL = (prediction.matches?.competition || '').includes('EPL');
  const compName = prediction.matches?.competition || '';
  const shareMeta = COMP_SHARE[compName] || { label: compName || 'Football', tags: '#Flipseer' };
  const hashtag = shareMeta.tags;
  const shareText = hasResult
    ? 'I predicted ' + outcomeLabel + ' in ' + matchName + ' with ' + prediction.confidence_pct + '% confidence - ' + (won ? 'earned +' + prediction.points_earned + ' pts!' : 'got it wrong this time') + '\n\nSee my full record: ' + profileUrl + '\n\n' + hashtag
    : 'I just predicted ' + outcomeLabel + ' in ' + matchName + ' with ' + prediction.confidence_pct + '% confidence!\n\nSee my record: ' + profileUrl + '\n\n' + hashtag;
  const encodedText = encodeURIComponent(shareText);
  const encodedUrl = encodeURIComponent(profileUrl);
  const accentColor = isEPL ? '#8B5CF6' : '#2E9E5E';
  return (
    <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.85)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, padding: '20px' }} onClick={onClose}>
      <div onClick={e => e.stopPropagation()} style={{ width: '100%', maxWidth: '400px', backgroundColor: '#0D1F0F', border: '1px solid ' + accentColor, borderRadius: '20px', overflow: 'hidden', boxShadow: '0 0 60px ' + accentColor + '50' }}>
        <div style={{ background: isEPL ? 'linear-gradient(135deg, #4C1D95, #8B5CF6)' : 'linear-gradient(135deg, #1A7A4A, #2E9E5E)', padding: '16px 20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span style={{ fontSize: '16px', fontWeight: 'bold', color: 'white' }}>⚽ FLIPSEER</span>
          <span style={{ fontSize: '11px', color: 'rgba(255,255,255,0.8)', backgroundColor: 'rgba(0,0,0,0.2)', padding: '3px 10px', borderRadius: '999px' }}>
            {shareMeta.label}
          </span>
        </div>
        <div style={{ padding: '24px' }}>
          <div style={{ fontSize: '16px', fontWeight: 'bold', color: 'white', marginBottom: '16px', textAlign: 'center' }}>{matchName}</div>
          <div style={{ backgroundColor: '#0D2B14', border: '1px solid #1A7A4A', borderRadius: '12px', padding: '16px', marginBottom: '16px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '10px' }}>
              <div>
                <div style={{ fontSize: '11px', color: '#6B7280', marginBottom: '3px' }}>MY PICK</div>
                <div style={{ fontSize: '18px', fontWeight: 'bold', color: accentColor }}>{outcomeLabel}</div>
              </div>
              <div style={{ textAlign: 'right' }}>
                <div style={{ fontSize: '11px', color: '#6B7280', marginBottom: '3px' }}>CONFIDENCE</div>
                <div style={{ fontSize: '18px', fontWeight: 'bold', color: accentColor }}>{prediction.confidence_pct}%</div>
              </div>
            </div>
            {hasResult ? (
              <div style={{ textAlign: 'center', backgroundColor: won ? 'rgba(139,92,246,0.15)' : 'rgba(127,29,29,0.15)', border: '1px solid ' + (won ? accentColor : '#7F1D1D'), borderRadius: '8px', padding: '8px', fontSize: '14px', fontWeight: 'bold', color: won ? '#C4B5FD' : '#FCA5A5' }}>
                {won ? '+' + prediction.points_earned + ' pts earned' : '0 pts - Missed this one'}
              </div>
            ) : (
              <div style={{ textAlign: 'center', backgroundColor: 'rgba(107,114,128,0.1)', border: '1px solid #374151', borderRadius: '8px', padding: '8px', fontSize: '13px', color: '#6B7280' }}>
                Awaiting result
              </div>
            )}
          </div>
          <div style={{ display: 'flex', gap: '10px', justifyContent: 'center', marginBottom: '16px' }}>
            {[
              { name: 'X', label: 'X', bg: '#000000', url: 'https://twitter.com/intent/tweet?text=' + encodedText + '&url=' + encodedUrl },
              { name: 'Facebook', label: 'f', bg: '#1877F2', url: 'https://www.facebook.com/sharer/sharer.php?u=' + encodedUrl + '&quote=' + encodedText },
              { name: 'WhatsApp', label: 'W', bg: '#25D366', url: 'https://wa.me/?text=' + encodedText },
            ].map(({ name, label, bg, url }) => (
              <a key={name} href={url} target="_blank" rel="noopener noreferrer"
                style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '4px', backgroundColor: bg, color: 'white', padding: '12px 8px', borderRadius: '12px', textDecoration: 'none' }}>
                <span style={{ fontSize: '18px', fontWeight: 'bold' }}>{label}</span>
                <span style={{ fontSize: '10px', opacity: 0.9 }}>{name}</span>
              </a>
            ))}
          </div>
          <button onClick={onClose} style={{ backgroundColor: 'transparent', border: '1px solid #374151', color: '#6B7280', padding: '8px 24px', borderRadius: '8px', cursor: 'pointer', fontSize: '13px', width: '100%' }}>Close</button>
        </div>
      </div>
    </div>
  );
}
// ── PREDICTION HISTORY ──
function PredictionHistory({ userId, username, activeCompetition }: {
  userId: string; username: string; activeCompetition: string;
}) {
  const [preds, setPreds] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [shareCard, setShareCard] = useState<any>(null);
  useEffect(() => {
    if (!userId) return;
    const fetchPreds = async () => {
      setLoading(true);
      const { data } = await supabase
        .from('predictions')
        .select('*, matches(home_team, away_team, home_score, away_score, status, kickoff, competition)')
        .eq('user_id', userId)
        .order('created_at', { ascending: false });
      if (data) setPreds(data);
      setLoading(false);
    };
    fetchPreds();
  }, [userId]);
  const filtered = activeCompetition === 'all'
    ? preds
    : preds.filter(p => (p.matches?.competition || 'World Cup 2026 (Archive)') === activeCompetition);
  if (loading) return <div style={{ textAlign: 'center', padding: '32px', color: '#6B7280' }}>Loading predictions...</div>;
  if (filtered.length === 0) {
    return (
      <div style={{ backgroundColor: '#0D2B14', border: '1px solid #1A7A4A', borderRadius: '14px', padding: '40px', textAlign: 'center' }}>
        <div style={{ fontSize: '48px', marginBottom: '16px' }}>📖</div>
        <p style={{ color: '#6B7280', fontSize: '15px', marginBottom: '8px' }}>No predictions yet</p>
        <p style={{ color: '#4B5563', fontSize: '13px', marginBottom: '20px' }}>
          {activeCompetition === 'all' ? 'Every prediction you make will live here forever.' : 'No ' + activeCompetition + ' predictions yet.'}
        </p>
        <a href="/predict" style={{ display: 'inline-block', backgroundColor: '#8B5CF6', color: 'white', padding: '12px 28px', borderRadius: '8px', textDecoration: 'none', fontWeight: 'bold', fontSize: '14px' }}>
          Predict EPL Now →
        </a>
      </div>
    );
  }
  return (
    <>
      {shareCard && (
        <ShareCard prediction={shareCard.prediction} matchName={shareCard.matchName} username={username} onClose={() => setShareCard(null)} />
      )}
      <div style={{ marginBottom: '12px', fontSize: '12px', color: '#6B7280' }}>
        {filtered.length} prediction{filtered.length !== 1 ? 's' : ''}
        {activeCompetition !== 'all' ? ' in ' + activeCompetition : ' across all competitions'}
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
        {filtered.map((p) => {
          const match = p.matches;
          const homeName = match?.home_team || 'Home';
          const awayName = match?.away_team || 'Away';
          const matchName = homeName + ' vs ' + awayName;
          const outcomeLabel = p.predicted_outcome === 'home' ? homeName
            : p.predicted_outcome === 'away' ? awayName : 'Draw';
          const hasResult = p.points_earned !== null && p.points_earned !== undefined;
          const won = p.points_earned > 0;
          const comp = match?.competition || 'World Cup 2026 (Archive)';
          const isEPL = comp.includes('EPL');
          const accentColor = isEPL ? '#8B5CF6' : '#2E9E5E';
          return (
            <div key={p.id} style={{ backgroundColor: '#0D2B14', border: '1px solid ' + (hasResult ? (won ? accentColor : '#7F1D1D') : '#1A7A4A'), borderRadius: '14px', padding: '18px 20px' }}>
              {activeCompetition === 'all' && (
                <div style={{ marginBottom: '8px' }}>
                  <span style={{ fontSize: '10px', color: isEPL ? '#8B5CF6' : '#F59E0B', backgroundColor: '#0D1F0F', border: '1px solid #1A3A1A', padding: '2px 8px', borderRadius: '999px' }}>
                    {isEPL ? '🏴󠁧󠁢󠁥󠁮󠁧󠁿' : '🏆'} {comp}
                  </span>
                </div>
              )}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
                <span style={{ fontSize: '14px', fontWeight: 'bold' }}>{matchName}</span>
                {hasResult ? (
                  <span style={{ fontSize: '12px', backgroundColor: won ? (isEPL ? '#4C1D95' : '#1A7A4A') : '#7F1D1D', color: won ? (isEPL ? '#C4B5FD' : '#6EE7B7') : '#FCA5A5', padding: '3px 12px', borderRadius: '999px', fontWeight: 'bold' }}>
                    {won ? '+' + p.points_earned + ' pts ✅' : '0 pts ❌'}
                  </span>
                ) : (
                  <span style={{ fontSize: '11px', backgroundColor: '#1A3A20', color: '#6B7280', padding: '3px 10px', borderRadius: '999px' }}>Pending ⏳</span>
                )}
              </div>
              {won && (p.base_points > 0 || p.exact_bonus > 0 || p.goal_diff_bonus > 0 || p.upset_bonus > 0) && (
                <div style={{ backgroundColor: '#0D1F0F', borderRadius: '8px', padding: '8px 12px', marginBottom: '10px', display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                  {p.base_points > 0 && <span style={{ fontSize: '11px', color: '#2E9E5E' }}>✅ +{p.base_points}</span>}
                  {p.goal_diff_bonus > 0 && <span style={{ fontSize: '11px', color: '#3B82F6' }}>📐 +{p.goal_diff_bonus}</span>}
                  {p.exact_bonus > 0 && <span style={{ fontSize: '11px', color: '#F59E0B' }}>🎯 +{p.exact_bonus}</span>}
                  {p.upset_bonus > 0 && <span style={{ fontSize: '11px', color: '#8B5CF6' }}>😱 +{p.upset_bonus}</span>}
                  {p.confidence_multiplier > 1 && <span style={{ fontSize: '11px', color: '#FB923C' }}>x{p.confidence_multiplier}</span>}
                </div>
              )}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                <div>
                  <span style={{ fontSize: '12px', color: '#9CA3AF' }}>Pick: </span>
                  <span style={{ fontSize: '14px', color: accentColor, fontWeight: 'bold' }}>{outcomeLabel}</span>
                </div>
                <div>
                  <span style={{ fontSize: '12px', color: '#9CA3AF' }}>Confidence: </span>
                  <span style={{ fontSize: '14px', color: accentColor, fontWeight: 'bold' }}>{p.confidence_pct}%</span>
                </div>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div style={{ fontSize: '11px', color: '#4B5563' }}>
                  {new Date(p.created_at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}
                </div>
                <button onClick={() => setShareCard({ prediction: p, matchName })}
                  style={{ display: 'flex', alignItems: 'center', gap: '6px', backgroundColor: isEPL ? '#4C1D95' : '#1A7A4A', color: 'white', border: 'none', padding: '7px 16px', borderRadius: '999px', fontSize: '12px', fontWeight: 'bold', cursor: 'pointer' }}>
                  🔗 Share
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </>
  );
}
// ── TOURNAMENT BREAKDOWN ──
function TournamentBreakdown({ userId }: { userId: string }) {
  const [tournaments, setTournaments] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    if (!userId) return;
    const fetchData = async () => {
      const { data } = await supabase
        .from('predictions')
        .select('points_earned, base_points, prediction_processed, matches(competition)')
        .eq('user_id', userId)
        .eq('prediction_processed', true);
      if (data && data.length > 0) {
        const grouped: { [key: string]: { pts: number; correct: number; total: number } } = {};
        data.forEach((p: any) => {
          const t = p.matches?.competition || 'World Cup 2026 (Archive)';
          if (!grouped[t]) grouped[t] = { pts: 0, correct: 0, total: 0 };
          grouped[t].pts += p.points_earned || 0;
          grouped[t].total += 1;
          if ((p.base_points || 0) > 0) grouped[t].correct += 1;
        });
        const result = Object.entries(grouped).map(([name, stats]) => ({
          name, pts: stats.pts, correct: stats.correct, total: stats.total,
          accuracy: stats.total > 0 ? Math.round((stats.correct / stats.total) * 100) : 0,
        }));
        // Sort EPL first
        result.sort((a, b) => (b.name.includes('EPL') ? 1 : 0) - (a.name.includes('EPL') ? 1 : 0));
        setTournaments(result);
      }
      setLoading(false);
    };
    fetchData();
  }, [userId]);
  const ICONS: { [key: string]: string } = {
    'World Cup 2026 (Archive)': '&#x1F3C6;',
    'EPL 2026/27': '&#x1F3F4;',
    'UCL 2026/27': '&#x2B50;',
    'FA Cup 2026/27': '&#x1F3C6;',
    'ISL 2026/27': '&#x1F1EE;&#x1F1F3;',
    'NPFL 2026/27': '&#x1F1F3;&#x1F1EC;',
    'Ghana PL 2026/27': '&#x1F1EC;&#x1F1ED;',
    'Liga 1 2026/27': '&#x1F1EE;&#x1F1E9;',
  };
  const COLORS: { [key: string]: string } = {
    'EPL 2026/27': '#8B5CF6',
    'UCL 2026/27': '#A78BFA',
    'FA Cup 2026/27': '#DC2626',
    'World Cup 2026 (Archive)': '#F59E0B',
    'ISL 2026/27': '#F59E0B',
    'NPFL 2026/27': '#2E9E5E',
    'Ghana PL 2026/27': '#F59E0B',
    'Liga 1 2026/27': '#EF4444',
  };
  if (loading) return null;
  return (
    <section style={{ marginBottom: '20px' }}>
      <h2 style={{ fontFamily: 'Georgia, serif', fontSize: '20px', marginBottom: '12px' }}>📊 Competition Breakdown</h2>
      <div style={{ backgroundColor: '#0D2B14', border: '1px solid #1A7A4A', borderRadius: '14px', overflow: 'hidden' }}>
        {tournaments.length > 0 ? tournaments.map((t) => {
          const color = COLORS[t.name] || '#2E9E5E';
          return (
            <div key={t.name} style={{ display: 'flex', alignItems: 'center', gap: '14px', padding: '16px 20px', borderBottom: '1px solid #1A3A1A' }}>
              <div style={{ fontSize: '24px' }} dangerouslySetInnerHTML={{ __html: ICONS[t.name] || '&#x26BD;' }} />
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: '14px', fontWeight: 'bold', color: 'white', marginBottom: '3px' }}>{t.name}</div>
                <div style={{ fontSize: '11px', color: '#6B7280' }}>{t.total} predictions · {t.correct} correct</div>
              </div>
              <div style={{ textAlign: 'right' }}>
                <div style={{ fontSize: '17px', fontWeight: 'bold', color }}>{t.pts} pts</div>
                <div style={{ fontSize: '11px', color: '#6B7280' }}>{t.accuracy}% accuracy</div>
              </div>
            </div>
          );
        }) : (
          <div style={{ padding: '24px', textAlign: 'center' }}>
            <div style={{ fontSize: '32px', marginBottom: '8px' }}>🏴󠁧󠁢󠁥󠁮󠁧󠁿</div>
            <p style={{ color: '#6B7280', fontSize: '13px', margin: 0 }}>Stats appear after match results are processed.</p>
          </div>
        )}
        <div style={{ padding: '12px 20px', backgroundColor: '#0D1F0F' }}>
          <p style={{ fontSize: '10px', color: '#4B5563', fontWeight: 'bold', letterSpacing: '1px', margin: '0 0 10px' }}>COMPETITIONS</p>
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            {UPCOMING_COMPETITIONS.map((t) => (
              <div key={t.name} style={{ display: 'flex', alignItems: 'center', gap: '6px', backgroundColor: '#0D2B14', border: '1px solid ' + t.color + '40', borderRadius: '999px', padding: '4px 12px' }}>
                <span style={{ fontSize: '14px' }} dangerouslySetInnerHTML={{ __html: t.icon }} />
                <span style={{ fontSize: '11px', color: '#6B7280' }}>{t.name}</span>
                <span style={{ fontSize: '10px', color: t.color, fontWeight: 'bold' }}>{t.date}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
// ── MAIN PROFILE PAGE ──
export default function Profile() {
  const [profile, setProfile] = useState<any>(null);
  const [badges, setBadges] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [userId, setUserId] = useState<string>('');
  const [username, setUsername] = useState<string>('');
  const [savingCountry, setSavingCountry] = useState(false);
  const [selectedCountry, setSelectedCountry] = useState('');
  const [error, setError] = useState<string>('');
  const [activeTab, setActiveTab] = useState('overview');
  const [activeCompetition, setActiveCompetition] = useState('all');
  const [userGroups, setUserGroups] = useState<any[]>([]);
  const [groupsLoading, setGroupsLoading] = useState(false);
  useEffect(() => {
    const getProfile = async () => {
      try {
        const { data: { session }, error: sessionError } = await supabase.auth.getSession();
        if (sessionError || !session) { window.location.href = '/auth'; return; }
        const uid = session.user.id;
        setUserId(uid);
        const { data: profileData, error: profileError } = await supabase
          .from('profiles').select('*').eq('id', uid).single();
        if (profileError) {
          if (profileError.code === 'PGRST116') {
            const fallbackUsername = session.user.email?.split('@')[0] || 'user';
            const { data: newProfile } = await supabase.from('profiles').insert([{
              id: uid, username: fallbackUsername, reputation: 0, total_points: 0,
              prediction_count: 0, correct_count: 0, streak: 0, best_streak: 0,
              accuracy_pct: 0, rank: 'Rookie', rank_icon: '🥉',
            }]).select().single();
            if (newProfile) { setProfile(newProfile); setUsername(newProfile.username); setSelectedCountry(newProfile.country || ''); }
          } else { setError(profileError.message); }
        } else if (profileData) {
          setProfile(profileData);
          setUsername(profileData.username || session.user.email?.split('@')[0] || 'user');
          setSelectedCountry(profileData.country || '');
        }
        const { data: badgeData } = await supabase
          .from('user_badges').select('*').eq('user_id', uid)
          .order('awarded_at', { ascending: false });
        setBadges(badgeData ?? []);
      } catch (err: any) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };
    getProfile();
  }, []);
  const fetchUserGroups = async (uid: string) => {
    setGroupsLoading(true);
    const { data: memberRows } = await supabase
      .from('group_members').select('group_id').eq('user_id', uid);
    if (memberRows && memberRows.length > 0) {
      const ids = memberRows.map((r: any) => r.group_id);
      const { data: groups } = await supabase
        .from('groups').select('id, name, competition, invite_code, created_at').in('id', ids);
      if (groups) {
        // get member counts
        const counts: { [key: string]: number } = {};
        await Promise.all(groups.map(async (g: any) => {
          const { count } = await supabase
            .from('group_members').select('*', { count: 'exact', head: true }).eq('group_id', g.id);
          counts[g.id] = count ?? 0;
        }));
        setUserGroups(groups.map((g: any) => ({ ...g, member_count: counts[g.id] || 0 })));
      }
    }
    setGroupsLoading(false);
  };

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    window.location.href = '/';
  };
  const handleSaveCountry = async () => {
    setSavingCountry(true);
    await supabase.from('profiles').update({ country: selectedCountry }).eq('id', userId);
    setProfile((prev: any) => ({ ...prev, country: selectedCountry }));
    setSavingCountry(false);
  };
  if (loading) return (
    <main style={{ backgroundColor: '#0D1F0F', minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <p style={{ color: '#8B5CF6', fontFamily: 'Georgia, serif', fontSize: '20px' }}>Loading your profile...</p>
    </main>
  );
  const tabs = [
    { key: 'overview', label: 'Overview', icon: '&#x1F4CA;', color: '#8B5CF6' },
    { key: 'predictions', label: 'Predictions', icon: '&#x1F3AF;', color: '#8B5CF6' },
    { key: 'leagues', label: 'Leagues', icon: '&#x1F465;', color: '#2E9E5E' },
    { key: 'badges', label: 'Badges', icon: '&#x1F3C5;', color: '#F59E0B' },
    { key: 'settings', label: 'Settings', icon: '&#x2699;', color: '#6B7280' },
  ];
  return (
    <main style={{ backgroundColor: '#0D1F0F', minHeight: '100vh', fontFamily: 'Arial, sans-serif', color: 'white' }}>
      {/* HERO HEADER */}
      <section style={{ textAlign: 'center', padding: '40px 20px 24px', background: 'linear-gradient(180deg, #1A0B2E 0%, #0D1F0F 100%)' }}>
        <div style={{ width: '80px', height: '80px', background: 'linear-gradient(135deg, #8B5CF6, #4C1D95)', borderRadius: '20px', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 14px', fontSize: '36px', boxShadow: '0 0 24px rgba(139,92,246,0.4)' }}>
          🏴󠁧󠁢󠁥󠁮󠁧󠁿
        </div>
        <h1 style={{ fontFamily: 'Georgia, serif', fontSize: '26px', marginBottom: '4px' }}>@{username}</h1>
        <p style={{ color: '#8B5CF6', fontSize: '13px', marginBottom: '4px', fontWeight: 'bold' }}>
          {profile?.rank_icon || '🥉'} {profile?.rank || 'Rookie'} Forecaster
        </p>
        {profile?.country && (
          <p style={{ color: '#6B7280', fontSize: '12px', marginBottom: '12px' }}>
            {COUNTRIES.find(c => c.code === profile.country)?.label?.replace(/&#x[^;]+;/g, '').trim() || profile.country}
          </p>
        )}
        {error && (
          <div style={{ backgroundColor: '#7F1D1D', border: '1px solid #EF4444', borderRadius: '8px', padding: '8px 16px', marginBottom: '12px', fontSize: '12px', color: '#FCA5A5', maxWidth: '400px', margin: '0 auto 12px' }}>
            ⚠️ {error}
          </div>
        )}
        <div style={{ display: 'flex', gap: '8px', justifyContent: 'center', flexWrap: 'wrap', marginBottom: '16px' }}>
          {badges.length > 0 && (
            <span style={{ backgroundColor: '#1C1A3A', border: '1px solid #8B5CF6', borderRadius: '999px', padding: '4px 14px', fontSize: '12px', color: '#C4B5FD', fontWeight: 'bold' }}>
              🏅 {badges.length} badge{badges.length !== 1 ? 's' : ''}
            </span>
          )}
          <a href={'/u/' + username} style={{ backgroundColor: '#0D2B14', border: '1px solid #8B5CF6', borderRadius: '999px', padding: '4px 14px', fontSize: '12px', color: '#8B5CF6', fontWeight: 'bold', textDecoration: 'none' }}>
            Public Profile →
          </a>
          <button onClick={handleSignOut} style={{ backgroundColor: 'transparent', border: '1px solid #1A3A1A', color: '#6B7280', padding: '4px 14px', borderRadius: '999px', cursor: 'pointer', fontSize: '12px' }}>
            Sign Out
          </button>
        </div>
      </section>
      {/* QUICK STATS BAR */}
      <div style={{ background: 'linear-gradient(180deg, #1A0B2E 0%, #0A1A0C 100%)', borderTop: '1px solid #2D1B69', borderBottom: '1px solid #2D1B69', padding: '20px' }}>
        <div style={{ maxWidth: '600px', margin: '0 auto', display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '4px', textAlign: 'center' }}>
          {[
            { value: profile?.total_points ?? 0, label: 'TOTAL REP', color: '#8B5CF6', big: true },
            { value: profile?.prediction_count ?? 0, label: 'PREDICTIONS', color: '#9CA3AF', big: false },
            { value: (profile?.accuracy_pct ?? 0) + '%', label: 'ACCURACY', color: '#F59E0B', big: false },
            { value: profile?.streak ?? 0, label: 'STREAK 🔥', color: '#EF4444', big: false },
          ].map(({ value, label, color, big }) => (
            <div key={label} style={{ padding: '8px 4px', borderRight: '1px solid #2D1B69' }}>
              <div style={{ fontSize: big ? '28px' : '22px', fontWeight: 'bold', color, fontFamily: 'Georgia, serif', lineHeight: 1 }}>{value}</div>
              <div style={{ fontSize: '9px', color: '#4B5563', marginTop: '4px', letterSpacing: '0.5px' }}>{label}</div>
            </div>
          ))}
        </div>
      </div>
      {/* SHARE + CHALLENGE BUTTONS */}
      <div style={{ textAlign: 'center', marginTop: '16px', display: 'flex', gap: '8px', justifyContent: 'center', flexWrap: 'wrap' }}>
        <button onClick={() => {
          const url = 'https://flipseer.com/u/' + (profile?.username || '');
          const text = 'My Football Reputation on Flipseer — ' + (profile?.total_points ?? 0) + ' REP · ' + (profile?.accuracy_pct ?? 0) + '% accuracy';
          if (typeof navigator !== 'undefined' && (navigator as any).share) {
            (navigator as any).share({ title: 'My Football Reputation — Flipseer', text, url }).catch(() => {});
          } else {
            navigator.clipboard.writeText(url);
            alert('Profile link copied!');
          }
        }} style={{ backgroundColor: '#2E9E5E', color: 'white', border: 'none', padding: '10px 24px', borderRadius: '8px', fontSize: '13px', fontWeight: 'bold', cursor: 'pointer', fontFamily: 'inherit' }}>
          📤 Share My Football Reputation
        </button>
        <a href="/groups" style={{ backgroundColor: 'transparent', color: '#F59E0B', border: '1px solid rgba(245,158,11,0.4)', padding: '10px 20px', borderRadius: '8px', fontSize: '13px', fontWeight: 'bold', textDecoration: 'none', display: 'inline-block' }}>
          👥 Challenge a Friend
        </a>
      </div>
      {/* COUNTRY REMINDER */}
      {!profile?.country && (
        <div style={{ maxWidth: '600px', margin: '16px auto 0', padding: '0 20px' }}>
          <div style={{ backgroundColor: 'rgba(245,158,11,0.1)', border: '1px solid #F59E0B', borderRadius: '12px', padding: '14px 20px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px', flexWrap: 'wrap' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <span style={{ fontSize: '20px' }}>🌍</span>
              <div>
                <div style={{ color: '#F59E0B', fontWeight: 'bold', fontSize: '14px' }}>Set your country!</div>
                <div style={{ color: '#9CA3AF', fontSize: '12px' }}>Appear on the national leaderboard</div>
              </div>
            </div>
            <button onClick={() => setActiveTab('settings')} style={{ backgroundColor: '#F59E0B', color: 'black', padding: '8px 16px', borderRadius: '8px', border: 'none', fontSize: '12px', fontWeight: 'bold', cursor: 'pointer', whiteSpace: 'nowrap' }}>
              Set Country →
            </button>
          </div>
        </div>
      )}
      {/* MAIN TABS */}
      <div style={{ maxWidth: '600px', margin: '20px auto 0', padding: '0 20px' }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: '8px', marginBottom: '20px' }}>
          {tabs.map(({ key, label, icon, color }) => (
            <button key={key} onClick={() => { setActiveTab(key); if (key === 'leagues' && userId && userGroups.length === 0) fetchUserGroups(userId); }}
              style={{ padding: '12px 4px', borderRadius: '12px', border: '2px solid ' + (activeTab === key ? color : '#1A3A1A'), backgroundColor: activeTab === key ? color + '20' : '#0D2B14', color: activeTab === key ? color : '#4B5563', cursor: 'pointer', fontSize: '10px', fontWeight: activeTab === key ? 'bold' : 'normal', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '4px', transition: 'all 0.2s ease' }}>
              <span style={{ fontSize: '22px' }} dangerouslySetInnerHTML={{ __html: icon }} />
              <span style={{ letterSpacing: '0.5px' }}>{label.toUpperCase()}</span>
            </button>
          ))}
        </div>
        {/* ── OVERVIEW TAB ── */}
        {activeTab === 'overview' && (
          <div>
            <div style={{ backgroundColor: '#0D2B14', border: '2px solid #8B5CF6', borderRadius: '20px', padding: '28px', textAlign: 'center', marginBottom: '16px', boxShadow: '0 0 32px rgba(139,92,246,0.2)' }}>
              <div style={{ fontSize: '56px', fontWeight: 'bold', color: '#8B5CF6', fontFamily: 'Georgia, serif', lineHeight: 1 }}>{profile?.total_points ?? 0}</div>
              <div style={{ fontSize: '12px', color: '#6B7280', letterSpacing: '3px', marginTop: '8px' }}>TOTAL POINTS</div>
              <div style={{ fontSize: '12px', color: '#4B5563', marginTop: '4px' }}>Across all competitions</div>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '12px', marginBottom: '20px' }}>
              {[
                { label: 'Predictions', value: profile?.prediction_count ?? 0, icon: '🎯' },
                { label: 'Correct', value: profile?.correct_count ?? 0, icon: '✅' },
                { label: 'Accuracy', value: (profile?.accuracy_pct ?? 0) + '%', icon: '📊' },
              ].map(({ label, value, icon }) => (
                <div key={label} style={{ backgroundColor: '#0D2B14', border: '1px solid #2D1B69', borderRadius: '14px', padding: '16px 8px', textAlign: 'center' }}>
                  <div style={{ fontSize: '20px', marginBottom: '4px' }}>{icon}</div>
                  <div style={{ fontSize: '22px', fontWeight: 'bold', color: '#8B5CF6', fontFamily: 'Georgia, serif' }}>{value}</div>
                  <div style={{ fontSize: '11px', color: '#6B7280', marginTop: '2px' }}>{label}</div>
                </div>
              ))}
            </div>
            <div style={{ backgroundColor: '#0D2B14', border: '1px solid #2D1B69', borderRadius: '14px', padding: '20px', marginBottom: '20px' }}>
              <h3 style={{ fontFamily: 'Georgia, serif', fontSize: '16px', marginBottom: '14px' }}>🏅 Rank Progress</h3>
              {[
                { rank: 'Rookie', icon: '🥉', min: 0, max: 49 },
                { rank: 'Predictor', icon: '🎯', min: 50, max: 199 },
                { rank: 'Expert', icon: '🔥', min: 200, max: 499 },
                { rank: 'Elite', icon: '⭐', min: 500, max: 999 },
                { rank: 'Legend', icon: '👑', min: 1000, max: 9999 },
              ].map(({ rank, icon, min, max }) => {
                const pts = profile?.total_points ?? 0;
                const active = pts >= min && pts <= max;
                return (
                  <div key={rank} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '9px 0', borderBottom: '1px solid #1A3A1A' }}>
                    <span style={{ fontSize: '13px', color: active ? '#8B5CF6' : '#6B7280', fontWeight: active ? 'bold' : 'normal' }}>
                      {icon} {rank}
                    </span>
                    <span style={{ fontSize: '11px', color: '#6B7280' }}>{min}-{max === 9999 ? 'above' : max} rep</span>
                    {active && <span style={{ fontSize: '11px', backgroundColor: '#4C1D95', color: '#C4B5FD', padding: '2px 10px', borderRadius: '999px', fontWeight: 'bold' }}>YOU ✓</span>}
                  </div>
                );
              })}
            </div>
            <TournamentBreakdown userId={userId} />
            <div style={{ display: 'flex', gap: '10px', marginBottom: '24px' }}>
              <a href="/predict" style={{ flex: 1, textAlign: 'center', backgroundColor: '#8B5CF6', color: 'white', padding: '12px', borderRadius: '10px', textDecoration: 'none', fontSize: '13px', fontWeight: 'bold' }}>
                🏴󠁧󠁢󠁥󠁮󠁧󠁿 Predict EPL Now
              </a>
              <a href={'/u/' + username} style={{ flex: 1, textAlign: 'center', backgroundColor: '#0D2B14', color: '#8B5CF6', border: '1px solid #8B5CF6', padding: '12px', borderRadius: '10px', textDecoration: 'none', fontSize: '13px', fontWeight: 'bold' }}>
                🔗 Public Profile
              </a>
            </div>
          </div>
        )}
        {/* ── PREDICTIONS TAB ── */}
        {activeTab === 'predictions' && (
          <div>
            <div style={{ display: 'flex', gap: '6px', marginBottom: '16px', overflowX: 'auto', paddingBottom: '4px' }}>
              {COMPETITION_TABS.map(({ key, label, icon }) => (
                <button key={key} onClick={() => setActiveCompetition(key)}
                  style={{ flexShrink: 0, padding: '6px 14px', borderRadius: '999px', border: '1px solid', borderColor: activeCompetition === key ? '#8B5CF6' : '#1A3A1A', backgroundColor: activeCompetition === key ? '#4C1D95' : 'transparent', color: activeCompetition === key ? 'white' : '#6B7280', cursor: 'pointer', fontSize: '12px', fontWeight: activeCompetition === key ? 'bold' : 'normal', display: 'flex', alignItems: 'center', gap: '4px' }}>
                  <span dangerouslySetInnerHTML={{ __html: icon }} />
                  {label}
                </button>
              ))}
            </div>
            <PredictionHistory userId={userId} username={username} activeCompetition={activeCompetition} />
          </div>
        )}
        {/* ── LEAGUES TAB ── */}
        {activeTab === 'leagues' && (
          <div style={{ paddingBottom: '32px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
              <h2 style={{ fontFamily: 'Georgia, serif', fontSize: '20px', margin: 0 }}>👥 Private Leagues</h2>
              <a href="/groups?create=1" style={{ backgroundColor: '#2E9E5E', color: 'white', padding: '8px 16px', borderRadius: '8px', textDecoration: 'none', fontSize: '12px', fontWeight: 'bold' }}>+ New League</a>
            </div>
            {groupsLoading ? (
              <div style={{ textAlign: 'center', padding: '32px', color: '#6B7280' }}>Loading leagues...</div>
            ) : userGroups.length === 0 ? (
              <div style={{ backgroundColor: '#0D2B14', border: '1px solid #1A7A4A', borderRadius: '14px', padding: '40px', textAlign: 'center' }}>
                <div style={{ fontSize: '48px', marginBottom: '16px' }}>🏆</div>
                <p style={{ color: '#6B7280', fontSize: '15px', marginBottom: '8px' }}>No private leagues yet</p>
                <p style={{ color: '#4B5563', fontSize: '13px', marginBottom: '20px' }}>Create a league and invite friends via WhatsApp</p>
                <a href="/groups?create=1" style={{ display: 'inline-block', backgroundColor: '#2E9E5E', color: 'white', padding: '12px 28px', borderRadius: '8px', textDecoration: 'none', fontWeight: 'bold', fontSize: '14px' }}>
                  Create Your First League →
                </a>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                {userGroups.map((g: any) => (
                  <a key={g.id} href={'/groups/' + g.id} style={{ display: 'block', backgroundColor: '#0D2B14', border: '1px solid #1A7A4A', borderRadius: '14px', padding: '18px 20px', textDecoration: 'none', transition: 'border-color 0.15s' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '8px' }}>
                      <div style={{ fontSize: '15px', fontWeight: 'bold', color: 'white' }}>{g.name}</div>
                      <span style={{ fontSize: '10px', backgroundColor: 'rgba(46,158,94,0.15)', color: '#2E9E5E', border: '1px solid rgba(46,158,94,0.3)', padding: '2px 8px', borderRadius: '999px', fontWeight: 'bold', whiteSpace: 'nowrap' }}>
                        {g.competition}
                      </span>
                    </div>
                    <div style={{ display: 'flex', gap: '16px' }}>
                      <span style={{ fontSize: '12px', color: '#6B7280' }}>👥 {g.member_count} member{g.member_count !== 1 ? 's' : ''}</span>
                      <span style={{ fontSize: '12px', color: '#4B5563' }}>🔑 {g.invite_code}</span>
                    </div>
                    <div style={{ marginTop: '10px', fontSize: '12px', color: '#2E9E5E', fontWeight: 'bold' }}>View Leaderboard →</div>
                  </a>
                ))}
                <a href="/groups" style={{ display: 'block', textAlign: 'center', backgroundColor: 'transparent', border: '1px dashed #1A7A4A', borderRadius: '14px', padding: '16px', color: '#6B7280', textDecoration: 'none', fontSize: '13px' }}>
                  View All Leagues →
                </a>
              </div>
            )}
          </div>
        )}

        {/* ── BADGES TAB ── */}
        {activeTab === 'badges' && (
          <div style={{ paddingBottom: '32px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
              <h2 style={{ fontFamily: 'Georgia, serif', fontSize: '20px', margin: 0 }}>🏅 Your Badges</h2>
              <a href="/how-to-predict-football" style={{ fontSize: '12px', color: '#8B5CF6', textDecoration: 'none' }}>How to earn →</a>
            </div>
            {badges.length === 0 ? (
              <div style={{ backgroundColor: '#0D2B14', border: '1px solid #2D1B69', borderRadius: '14px', padding: '40px', textAlign: 'center' }}>
                <div style={{ fontSize: '40px', marginBottom: '12px' }}>🏅</div>
                <p style={{ color: '#6B7280', fontSize: '14px', marginBottom: '16px' }}>No badges yet — predict correctly to earn them!</p>
                <a href="/predict" style={{ color: '#8B5CF6', fontSize: '13px', textDecoration: 'none', fontWeight: 'bold' }}>Start predicting →</a>
              </div>
            ) : (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '10px' }}>
                {badges.map((b) => {
                  const color = BADGE_COLORS[b.badge_type] ?? '#8B5CF6';
                  return (
                    <div key={b.id} style={{ backgroundColor: '#0D2B14', border: '1px solid ' + color + '40', borderRadius: '12px', padding: '14px', display: 'flex', alignItems: 'flex-start', gap: '10px' }}>
                      <div style={{ fontSize: '28px', lineHeight: 1 }}>{b.badge_icon}</div>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ fontSize: '13px', fontWeight: 'bold', color, marginBottom: '2px' }}>{b.badge_label}</div>
                        <div style={{ fontSize: '10px', color: '#4B5563' }}>{new Date(b.awarded_at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}</div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
        {/* ── SETTINGS TAB ── */}
        {activeTab === 'settings' && (
          <div style={{ paddingBottom: '32px' }}>
            <div id="country-selector" style={{ marginBottom: '24px' }}>
              <h2 style={{ fontFamily: 'Georgia, serif', fontSize: '20px', marginBottom: '12px' }}>🌍 Your Nation</h2>
              <div style={{ backgroundColor: '#0D2B14', border: '1px solid #2D1B69', borderRadius: '14px', padding: '20px' }}>
                <p style={{ color: '#6B7280', fontSize: '13px', marginBottom: '12px' }}>
                  Your nation determines which leaderboard you compete on. Every prediction earns points for your country.
                </p>
                <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: '16px' }}>
                  {COUNTRIES.map(c => (
                    <button key={c.code} onClick={() => setSelectedCountry(c.code)}
                      style={{ padding: '6px 12px', borderRadius: '999px', border: '1px solid', borderColor: selectedCountry === c.code ? '#8B5CF6' : '#1A7A4A', backgroundColor: selectedCountry === c.code ? '#4C1D95' : 'transparent', color: selectedCountry === c.code ? 'white' : '#9CA3AF', fontSize: '12px', cursor: 'pointer' }}
                      dangerouslySetInnerHTML={{ __html: c.label }}
                    />
                  ))}
                </div>
                <button onClick={handleSaveCountry} disabled={savingCountry}
                  style={{ backgroundColor: '#8B5CF6', color: 'white', border: 'none', padding: '10px 24px', borderRadius: '8px', cursor: 'pointer', fontWeight: 'bold', fontSize: '13px', opacity: savingCountry ? 0.7 : 1 }}>
                  {savingCountry ? 'Saving...' : 'Save Nation'}
                </button>
              </div>
            </div>
            <div>
              <h2 style={{ fontFamily: 'Georgia, serif', fontSize: '20px', marginBottom: '12px' }}>👤 Account</h2>
              <div style={{ backgroundColor: '#0D2B14', border: '1px solid #2D1B69', borderRadius: '14px', padding: '20px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingBottom: '12px', borderBottom: '1px solid #1A3A1A', marginBottom: '12px' }}>
                  <div>
                    <div style={{ fontSize: '13px', color: '#6B7280' }}>Username</div>
                    <div style={{ fontSize: '15px', color: 'white', fontWeight: 'bold' }}>@{username}</div>
                  </div>
                  <span style={{ fontSize: '11px', color: '#4B5563' }}>Permanent</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div style={{ fontSize: '13px', color: '#6B7280' }}>
                    {profile?.created_at ? 'Member since ' + new Date(profile.created_at).toLocaleDateString('en-GB', { month: 'long', year: 'numeric' }) : ''}
                  </div>
                  <button onClick={handleSignOut} style={{ backgroundColor: 'transparent', border: '1px solid #374151', color: '#6B7280', padding: '6px 14px', borderRadius: '8px', cursor: 'pointer', fontSize: '12px' }}>
                    Sign Out
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </main>
  );
}
