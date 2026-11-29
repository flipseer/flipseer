'use client';
import { useState, useEffect } from 'react';
import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

const COUNTRY_FLAGS: { [key: string]: string } = {
  'IN': '🇮🇳', 'BR': '🇧🇷', 'AR': '🇦🇷', 'FR': '🇫🇷', 'DE': '🇩🇪',
  'GB': '🏴󠁧󠁢󠁥󠁮󠁧󠁿', 'ES': '🇪🇸', 'PT': '🇵🇹', 'NG': '🇳🇬', 'ID': '🇮🇩',
  'US': '🇺🇸', 'MX': '🇲🇽', 'JP': '🇯🇵', 'MA': '🇲🇦', 'GH': '🇬🇭', 'TR': '🇹🇷',
};

type H2HMatch = {
  home_team: string;
  away_team: string;
  home_score: number | null;
  away_score: number | null;
  kickoff: string | null;
  home_team_logo: string | null;
  away_team_logo: string | null;
};

type Props = {
  home: string;
  away: string;
  slug: string;
  match: any;
  predictions: any[];
  communityStats: { home: number; draw: number; away: number; total: number };
  h2hMatches?: H2HMatch[];
  relatedMatches?: { slug: string; home_team: string; away_team: string; kickoff: string | null }[];
};

function TeamLogo({ logo, name, size = 48 }: { logo: string | null; name: string; size?: number }) {
  if (!logo) return null;
  return (
    <img
      src={logo}
      alt={name}
      width={size}
      height={size}
      style={{ objectFit: 'contain', flexShrink: 0 }}
      onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }}
    />
  );
}

function WinShareCard({
  home, away, competition, slug, match,
  userPrediction, userProfile, displayHomeScore, displayAwayScore,
}: {
  home: string; away: string; competition: string; slug: string; match: any;
  userPrediction: any; userProfile: any;
  displayHomeScore: number; displayAwayScore: number;
}) {
  const [shareCopied, setShareCopied] = useState(false);

  const correctOutcome =
    displayHomeScore > displayAwayScore ? 'home' :
    displayHomeScore < displayAwayScore ? 'away' : 'draw';

  const userWon = userPrediction?.predicted_outcome === correctOutcome;

  if (!userWon) return null;

  const accuracyPct = userProfile?.accuracy_pct
    ? Math.round(Number(userProfile.accuracy_pct))
    : null;
  const streak = userProfile?.streak ?? 0;
  const totalPoints = userProfile?.total_points ?? 0;
  const rank = userProfile?.rank || null;
  const rankIcon = userProfile?.rank_icon || '⚽';
  const username = userProfile?.username || 'You';

  const predictedOutcomeLabel =
    userPrediction.predicted_outcome === 'home' ? `${home} Win` :
    userPrediction.predicted_outcome === 'away' ? `${away} Win` : 'Draw';

  const hasScorePrediction =
    userPrediction.predicted_home_score !== null &&
    userPrediction.predicted_away_score !== null;

  const exactScore =
    hasScorePrediction &&
    userPrediction.predicted_home_score === displayHomeScore &&
    userPrediction.predicted_away_score === displayAwayScore;

  const shareText = [
    exactScore
      ? `🎯 Exact score! I called ${home} ${displayHomeScore}-${displayAwayScore} ${away} on Flipseer!`
      : `✅ Called it! ${home} ${displayHomeScore}-${displayAwayScore} ${away} — I predicted ${predictedOutcomeLabel}`,
    ``,
    streak > 1 ? `🔥 ${streak}-match winning streak` : '',
    accuracyPct !== null ? `📊 ${accuracyPct}% prediction accuracy` : '',
    rank ? `${rankIcon} Rank: ${rank}` : '',
    ``,
    `Build your football reputation → flipseer.com/matches/${slug}`,
    `No betting · permanent record · #Flipseer`,
  ].filter(line => line !== undefined && !(line === '' && true)).join('\n').replace(/\n{3,}/g, '\n\n');

  const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(shareText)}`;

  return (
    <div style={{
      background: exactScore
        ? 'linear-gradient(135deg, #0D2B14 0%, #1A4A1A 100%)'
        : 'linear-gradient(135deg, #0D2B14 0%, #0D3A1A 100%)',
      border: exactScore ? '2px solid #2E9E5E' : '1px solid #1A7A4A',
      borderRadius: '16px',
      padding: '24px',
      marginBottom: '24px',
      position: 'relative',
      overflow: 'hidden',
    }}>
      {/* Glow effect */}
      <div style={{
        position: 'absolute', top: 0, right: 0,
        width: '120px', height: '120px',
        background: 'radial-gradient(circle, rgba(46,158,94,0.15) 0%, transparent 70%)',
        pointerEvents: 'none',
      }} />

      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '16px' }}>
        <div style={{ fontSize: '36px' }}>{exactScore ? '🎯' : '✅'}</div>
        <div>
          <div style={{ color: '#2E9E5E', fontWeight: 'bold', fontSize: '18px', fontFamily: 'Georgia, serif' }}>
            {exactScore ? 'Exact Score! You nailed it.' : 'You called it right!'}
          </div>
          <div style={{ color: '#6B7280', fontSize: '12px', marginTop: '2px' }}>
            @{username} · predicted {predictedOutcomeLabel}
            {hasScorePrediction ? ` · ${userPrediction.predicted_home_score}-${userPrediction.predicted_away_score}` : ''}
          </div>
        </div>
      </div>

      {/* Stats row */}
      <div style={{ display: 'flex', gap: '8px', marginBottom: '20px', flexWrap: 'wrap' }}>
        {accuracyPct !== null && (
          <div style={{ backgroundColor: 'rgba(46,158,94,0.1)', border: '1px solid #1A7A4A', borderRadius: '8px', padding: '10px 14px', textAlign: 'center', flex: 1, minWidth: '70px' }}>
            <div style={{ color: '#2E9E5E', fontWeight: 'bold', fontSize: '20px' }}>{accuracyPct}%</div>
            <div style={{ color: '#6B7280', fontSize: '10px', marginTop: '2px' }}>Accuracy</div>
          </div>
        )}
        {streak > 0 && (
          <div style={{ backgroundColor: 'rgba(46,158,94,0.1)', border: '1px solid #1A7A4A', borderRadius: '8px', padding: '10px 14px', textAlign: 'center', flex: 1, minWidth: '70px' }}>
            <div style={{ color: '#F59E0B', fontWeight: 'bold', fontSize: '20px' }}>🔥{streak}</div>
            <div style={{ color: '#6B7280', fontSize: '10px', marginTop: '2px' }}>Streak</div>
          </div>
        )}
        {totalPoints > 0 && (
          <div style={{ backgroundColor: 'rgba(46,158,94,0.1)', border: '1px solid #1A7A4A', borderRadius: '8px', padding: '10px 14px', textAlign: 'center', flex: 1, minWidth: '70px' }}>
            <div style={{ color: '#2E9E5E', fontWeight: 'bold', fontSize: '20px' }}>{totalPoints}</div>
            <div style={{ color: '#6B7280', fontSize: '10px', marginTop: '2px' }}>Points</div>
          </div>
        )}
        {rank && (
          <div style={{ backgroundColor: 'rgba(46,158,94,0.1)', border: '1px solid #1A7A4A', borderRadius: '8px', padding: '10px 14px', textAlign: 'center', flex: 1, minWidth: '70px' }}>
            <div style={{ color: 'white', fontWeight: 'bold', fontSize: '16px' }}>{rankIcon}</div>
            <div style={{ color: '#6B7280', fontSize: '10px', marginTop: '2px' }}>{rank}</div>
          </div>
        )}
      </div>

      {/* Share buttons */}
      <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
        <a
          href={whatsappUrl}
          target="_blank"
          rel="noopener noreferrer"
          style={{
            flex: 1,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '8px',
            backgroundColor: '#25D366',
            color: 'white',
            padding: '12px 20px',
            borderRadius: '10px',
            textDecoration: 'none',
            fontSize: '14px',
            fontWeight: 'bold',
            minWidth: '140px',
          }}
        >
          📱 Share on WhatsApp
        </a>
        <button
          onClick={() => {
            navigator.clipboard.writeText(shareText).catch(() => {});
            setShareCopied(true);
            setTimeout(() => setShareCopied(false), 2000);
          }}
          style={{
            backgroundColor: 'transparent',
            color: '#9CA3AF',
            border: '1px solid #1A3A1A',
            padding: '12px 20px',
            borderRadius: '10px',
            fontSize: '14px',
            cursor: 'pointer',
            whiteSpace: 'nowrap',
          }}
        >
          {shareCopied ? '✅ Copied' : '🔗 Copy'}
        </button>
      </div>
    </div>
  );
}

export default function MatchPageClient({ home, away, slug, match, predictions, communityStats, h2hMatches = [], relatedMatches = [] }: Props) {
  const [copied, setCopied] = useState(false);
  const [liveScore, setLiveScore] = useState<{ home: number; away: number } | null>(
    match?.status === 'live' || match?.status === 'locked' || match?.status === 'completed'
      ? { home: match.home_score ?? 0, away: match.away_score ?? 0 }
      : null
  );
  const [liveStatus, setLiveStatus] = useState<string>(match?.status || 'upcoming');
  const [lastUpdated, setLastUpdated] = useState<string>('');
  const [events, setEvents] = useState<any[]>([]);
  const [kickoffDisplay, setKickoffDisplay] = useState<string>('');
  const [h2hDates, setH2hDates] = useState<string[]>([]);

  // Win-share card state
  const [userPrediction, setUserPrediction] = useState<any>(null);
  const [userProfile, setUserProfile] = useState<any>(null);
  const [authChecked, setAuthChecked] = useState(false);

  useEffect(() => {
    if (match?.kickoff) {
      const utc = match.kickoff.endsWith('Z') ? match.kickoff : match.kickoff.replace(' ', 'T') + 'Z';
      setKickoffDisplay(new Date(utc).toLocaleString('en-GB', {
        day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit', hour12: true,
      }));
    }
    setH2hDates(h2hMatches.map(m => {
      if (!m.kickoff) return '';
      const utc = m.kickoff.endsWith('Z') ? m.kickoff : m.kickoff.replace(' ', 'T') + 'Z';
      return new Date(utc).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: '2-digit' });
    }));
  }, [match?.kickoff, h2hMatches]);

  // Fetch logged-in user's prediction + profile for win-share card
  useEffect(() => {
    if (!match?.id) { setAuthChecked(true); return; }

    const fetchUserData = async () => {
      try {
        const { data: { session } } = await supabase.auth.getSession();
        if (!session?.user) { setAuthChecked(true); return; }

        const userId = session.user.id;

        const [predRes, profileRes] = await Promise.all([
          supabase
            .from('predictions')
            .select('predicted_outcome, predicted_home_score, predicted_away_score, confidence_pct')
            .eq('match_id', match.id)
            .eq('user_id', userId)
            .limit(1)
            .single(),
          supabase
            .from('profiles')
            .select('username, accuracy_pct, total_points, streak, best_streak, rank, rank_icon, country')
            .eq('id', userId)
            .single(),
        ]);

        if (predRes.data) setUserPrediction(predRes.data);
        if (profileRes.data) setUserProfile(profileRes.data);
      } catch (_) {}
      setAuthChecked(true);
    };

    fetchUserData();
  }, [match?.id]);

  useEffect(() => {
    const kickoffPassed = match?.kickoff
      ? new Date() > new Date(match.kickoff.endsWith('Z') ? match.kickoff : match.kickoff.replace(' ', 'T') + 'Z')
      : false;

    if (kickoffPassed && match?.status === 'upcoming') {
      fetch(`/api/match-status?slug=${slug}`, { cache: 'no-store' })
        .then(r => r.json())
        .then(data => {
          if (data?.status === 'completed') {
            setLiveStatus('completed');
            setLiveScore({ home: data.home_score ?? 0, away: data.away_score ?? 0 });
          } else if (data?.status === 'live' || data?.status === 'locked') {
            setLiveStatus('live');
            setLiveScore({ home: data.home_score ?? 0, away: data.away_score ?? 0 });
          }
        })
        .catch(() => {});
    }

    if (match?.status === 'completed' || match?.status === 'finished') return;
    if (liveStatus === 'completed') return;
    if (match?.status !== 'live' && match?.status !== 'locked' && !kickoffPassed) return;

    const poll = async () => {
      try {
        const res = await fetch('/api/live-scores', { cache: 'no-store' });
        if (!res.ok) return;
        const data = await res.json();
        const live: any[] = data?.live || [];
        const found = live.find((f: any) => {
          if (match?.api_id && f.api_id === match.api_id) return true;
          return (
            f.home?.toLowerCase().includes(home.toLowerCase()) ||
            f.away?.toLowerCase().includes(away.toLowerCase())
          );
        });
        if (found) {
          const newStatus = found.status === 'completed' ? 'completed' : 'live';
          setLiveStatus(newStatus);
          if (match?.status !== 'completed' && match?.status !== 'finished') {
            setLiveScore({ home: found.home_score ?? 0, away: found.away_score ?? 0 });
          }
          setLastUpdated(
            new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', second: '2-digit' })
          );
        } else {
          fetch(`/api/match-status?slug=${slug}`, { cache: 'no-store' })
            .then(r => r.json())
            .then(data => {
              if (data?.status === 'completed') {
                setLiveStatus('completed');
                setLiveScore({ home: data.home_score ?? 0, away: data.away_score ?? 0 });
              }
            })
            .catch(() => {});
        }
      } catch (_) {}
    };

    const fetchEvents = async () => {
      if (!match?.api_id) return;
      try {
        const res = await fetch(`/api/match-events?fixture=${match.api_id}`, { cache: 'no-store' });
        if (!res.ok) return;
        const data = await res.json();
        setEvents(data?.events || []);
      } catch (_) {}
    };

    poll();
    fetchEvents();
    const interval = setInterval(() => { poll(); fetchEvents(); }, 30_000);
    return () => clearInterval(interval);
  }, [match?.status, match?.api_id, home, away, slug]);

  const getPct = (n: number) =>
    communityStats.total === 0 ? 0 : Math.round((n / communityStats.total) * 100);
  const homePct = getPct(communityStats.home);
  const drawPct = getPct(communityStats.draw);
  const awayPct = getPct(communityStats.away);

  const isCompleted = liveStatus === 'completed';
  const isLive = liveStatus === 'live' || liveStatus === 'locked';
  const isUpcoming = liveStatus === 'upcoming';

  const displayHomeScore = liveScore?.home ?? match?.home_score ?? 0;
  const displayAwayScore = liveScore?.away ?? match?.away_score ?? 0;

  const competition = match?.competition?.replace(' 2026/27', '') || 'Football';

  const lockTimeStr = (() => {
    if (!match?.kickoff || !isUpcoming) return '';
    const utc = match.kickoff.endsWith('Z') ? match.kickoff : match.kickoff.replace(' ', 'T') + 'Z';
    const d = new Date(utc);
    const time = d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', hour12: true });
    const date = d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
    return `🕐 Lock closes ${time} on ${date}`;
  })();

  const shareText = [
    `⚽ ${home} vs ${away} — ${competition}`,
    lockTimeStr,
    communityStats.total > 0
      ? `📊 ${homePct}% back ${home} · ${drawPct}% Draw · ${awayPct}% ${away}`
      : '',
    `\nPredict before kickoff → flipseer.com/matches/${slug}`,
    `No betting · permanent record · #Flipseer`,
  ].filter(Boolean).join('\n');

  const authUrl = `/auth?next=/matches/${encodeURIComponent(slug)}`;

  const getEventIcon = (e: any) => {
    if (e.type === 'Goal') {
      if (e.detail === 'Own Goal') return '⚽🔴';
      if (e.detail === 'Penalty') return '⚽(P)';
      return '⚽';
    }
    if (e.type === 'Card') {
      if (e.detail === 'Red Card') return '🟥';
      if (e.detail === 'Yellow Red Card') return '🟨🟥';
      return '🟨';
    }
    if (e.type === 'subst') return '🔄';
    return '•';
  };

  let homeWins = 0, draws = 0, awayWins = 0;
  h2hMatches.forEach(m => {
    if (m.home_score === null || m.away_score === null) return;
    const homeIsHome = m.home_team === home;
    const homeGoals = homeIsHome ? m.home_score : m.away_score;
    const awayGoals = homeIsHome ? m.away_score : m.home_score;
    if (homeGoals > awayGoals) homeWins++;
    else if (homeGoals < awayGoals) awayWins++;
    else draws++;
  });

  const homeLogo = match?.home_team_logo || null;
  const awayLogo = match?.away_team_logo || null;

  return (
    <main style={{ backgroundColor: '#0D1F0F', minHeight: '100vh', fontFamily: 'Arial, sans-serif', color: 'white', paddingBottom: '60px' }}>

      {/* HERO */}
      <div style={{ background: 'linear-gradient(180deg, #0D2B14 0%, #0D1F0F 100%)', padding: '48px 20px 32px', textAlign: 'center', borderBottom: '1px solid #1A3A1A' }}>
        <p style={{ fontSize: '11px', color: '#2E9E5E', fontWeight: 'bold', letterSpacing: '3px', marginBottom: '16px' }}>
          FLIPSEER · FOOTBALL REPUTATION {match?.competition ? '· ' + competition : ''}
        </p>

        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '12px', marginBottom: '20px', flexWrap: 'nowrap' }}>
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '8px', minWidth: '80px' }}>
            {homeLogo && (
              <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                <TeamLogo logo={homeLogo} name={home} size={48} />
              </div>
            )}
            <h2 style={{ fontFamily: 'Georgia, serif', fontSize: 'clamp(14px, 3.5vw, 36px)', margin: 0, textAlign: 'right' }}>{home}</h2>
          </div>

          <div style={{ textAlign: 'center', flexShrink: 0 }}>
            {isCompleted ? (
              <div style={{ backgroundColor: '#0D2B14', border: '1px solid #1A7A4A', borderRadius: '10px', padding: '8px 16px' }}>
                <span style={{ fontSize: '28px', fontWeight: 'bold', color: '#2E9E5E', fontFamily: 'Georgia, serif' }}>
                  {displayHomeScore} - {displayAwayScore}
                </span>
                <div style={{ fontSize: '10px', color: '#6B7280', marginTop: '4px' }}>FULL TIME</div>
              </div>
            ) : isLive ? (
              <div style={{ backgroundColor: '#0D2B14', border: '1px solid #EF4444', borderRadius: '10px', padding: '8px 16px' }}>
                <span style={{ fontSize: '28px', fontWeight: 'bold', color: '#EF4444', fontFamily: 'Georgia, serif' }}>
                  {displayHomeScore} - {displayAwayScore}
                </span>
                <div style={{ fontSize: '10px', color: '#EF4444', marginTop: '4px' }}>● LIVE</div>
                {lastUpdated && (
                  <div style={{ fontSize: '9px', color: '#4B5563', marginTop: '2px' }}>Updated {lastUpdated}</div>
                )}
              </div>
            ) : (
              <div style={{ fontSize: '24px', color: '#4B5563', fontWeight: 'bold' }}>vs</div>
            )}
            {kickoffDisplay && !isCompleted && !isLive && (
              <div style={{ fontSize: '11px', color: '#6B7280', marginTop: '8px', whiteSpace: 'nowrap' }}>{kickoffDisplay}</div>
            )}
          </div>

          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: '8px', minWidth: '80px' }}>
            {awayLogo && (
              <div style={{ display: 'flex', justifyContent: 'flex-start' }}>
                <TeamLogo logo={awayLogo} name={away} size={48} />
              </div>
            )}
            <h2 style={{ fontFamily: 'Georgia, serif', fontSize: 'clamp(14px, 3.5vw, 36px)', margin: 0, textAlign: 'left' }}>{away}</h2>
          </div>
        </div>

        <div style={{ marginBottom: '20px' }}>
          {isCompleted && <span style={{ backgroundColor: '#1A3A1A', color: '#6B7280', padding: '4px 14px', borderRadius: '999px', fontSize: '12px' }}>Match Completed</span>}
          {isLive && <span style={{ backgroundColor: 'rgba(239,68,68,0.15)', color: '#EF4444', padding: '4px 14px', borderRadius: '999px', fontSize: '12px', border: '1px solid #EF4444' }}>🔴 Live Now</span>}
          {isUpcoming && <span style={{ backgroundColor: 'rgba(46,158,94,0.15)', color: '#2E9E5E', padding: '4px 14px', borderRadius: '999px', fontSize: '12px', border: '1px solid #2E9E5E' }}>🟢 Upcoming</span>}
        </div>

        <div style={{ display: 'flex', gap: '10px', justifyContent: 'center', flexWrap: 'wrap' }}>
          {isUpcoming && (
            <a href={authUrl} style={{ backgroundColor: '#2E9E5E', color: 'white', padding: '12px 28px', borderRadius: '10px', textDecoration: 'none', fontSize: '15px', fontWeight: 'bold' }}>
              ⚽ Predict This Match →
            </a>
          )}
          <a href={'https://wa.me/?text=' + encodeURIComponent(shareText)} target="_blank" rel="noopener noreferrer"
            style={{ backgroundColor: '#25D366', color: 'white', padding: '12px 20px', borderRadius: '10px', textDecoration: 'none', fontSize: '15px', fontWeight: 'bold' }}>
            📱 Share
          </a>
          <button onClick={() => { navigator.clipboard.writeText('flipseer.com/matches/' + slug); setCopied(true); setTimeout(() => setCopied(false), 2000); }}
            style={{ backgroundColor: 'transparent', color: '#9CA3AF', border: '1px solid #1A3A1A', padding: '12px 20px', borderRadius: '10px', fontSize: '15px', cursor: 'pointer' }}>
            {copied ? '✅ Copied' : '🔗 Copy Link'}
          </button>
        </div>
      </div>

      <div style={{ maxWidth: '700px', margin: '0 auto', padding: '32px 20px 0' }}>

        {/* WIN SHARE CARD — shown only to logged-in users who predicted correctly */}
        {authChecked && isCompleted && userPrediction && userProfile && (
          <WinShareCard
            home={home}
            away={away}
            competition={competition}
            slug={slug}
            match={match}
            userPrediction={userPrediction}
            userProfile={userProfile}
            displayHomeScore={displayHomeScore}
            displayAwayScore={displayAwayScore}
          />
        )}

        {/* TELEGRAM CTA BANNER */}
        <a
          href="https://t.me/flipseer"
          target="_blank"
          rel="noopener noreferrer"
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            backgroundColor: '#0D2B14',
            border: '1px solid #1A4A2A',
            borderRadius: '14px',
            padding: '16px 20px',
            marginBottom: '24px',
            textDecoration: 'none',
            gap: '12px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <span style={{ fontSize: '24px' }}>✈️</span>
            <div>
              <div style={{ color: 'white', fontWeight: 'bold', fontSize: '14px' }}>
                Get live scores &amp; results on Telegram
              </div>
              <div style={{ color: '#6B7280', fontSize: '12px', marginTop: '2px' }}>
                Instant alerts for EPL · UCL · Liga 1 · ISL · Ghana PL
              </div>
            </div>
          </div>
          <span style={{
            backgroundColor: '#229ED9',
            color: 'white',
            padding: '8px 14px',
            borderRadius: '8px',
            fontSize: '13px',
            fontWeight: 'bold',
            whiteSpace: 'nowrap',
            flexShrink: 0,
          }}>
            Join Free →
          </span>
        </a>

        {/* LIVE EVENTS FEED */}
        {(isLive || isCompleted) && events.length > 0 && (
          <div style={{ backgroundColor: '#0D2B14', border: '1px solid #1A3A1A', borderRadius: '14px', padding: '20px', marginBottom: '24px' }}>
            <h2 style={{ fontFamily: 'Georgia, serif', fontSize: '18px', marginBottom: '16px', margin: '0 0 16px 0' }}>
              ⚡ Match Events
            </h2>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {events.map((e: any, i: number) => (
                <div key={i} style={{ display: 'flex', alignItems: 'center', gap: '12px', fontSize: '13px' }}>
                  <span style={{ color: '#6B7280', minWidth: '32px', textAlign: 'right', fontSize: '12px' }}>
                    {e.time?.elapsed}&apos;
                  </span>
                  <span style={{ fontSize: '16px' }}>{getEventIcon(e)}</span>
                  <div style={{ flex: 1 }}>
                    <span style={{ color: 'white', fontWeight: 'bold' }}>{e.player?.name}</span>
                    {e.assist?.name && (
                      <span style={{ color: '#6B7280' }}> (assist: {e.assist.name})</span>
                    )}
                    <span style={{ color: '#4B5563', marginLeft: '6px', fontSize: '11px' }}>{e.team?.name}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* COMMUNITY PREDICTION */}
        {communityStats.total > 0 ? (
          <div style={{ backgroundColor: '#0D2B14', border: '1px solid #1A7A4A', borderRadius: '14px', padding: '24px', marginBottom: '24px' }}>
            <h2 style={{ fontFamily: 'Georgia, serif', fontSize: '18px', margin: '0 0 4px 0' }}>🌍 Community Prediction</h2>
            <p style={{ color: '#6B7280', fontSize: '12px', margin: '0 0 20px 0' }}>{communityStats.total} Flipseer forecasters have predicted this match</p>
            <div style={{ display: 'flex', borderRadius: '8px', overflow: 'hidden', height: '12px', marginBottom: '12px' }}>
              {homePct > 0 && <div style={{ width: homePct + '%', backgroundColor: '#2E9E5E', transition: 'width 1s ease' }} />}
              {drawPct > 0 && <div style={{ width: drawPct + '%', backgroundColor: '#6B7280' }} />}
              {awayPct > 0 && <div style={{ width: awayPct + '%', backgroundColor: '#3B82F6' }} />}
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px' }}>
              <div>
                <div style={{ color: '#2E9E5E', fontWeight: 'bold', fontSize: '20px' }}>{homePct}%</div>
                <div style={{ color: '#6B7280' }}>{home} Win</div>
              </div>
              <div style={{ textAlign: 'center' }}>
                <div style={{ color: '#9CA3AF', fontWeight: 'bold', fontSize: '20px' }}>{drawPct}%</div>
                <div style={{ color: '#6B7280' }}>Draw</div>
              </div>
              <div style={{ textAlign: 'right' }}>
                <div style={{ color: '#3B82F6', fontWeight: 'bold', fontSize: '20px' }}>{awayPct}%</div>
                <div style={{ color: '#6B7280' }}>{away} Win</div>
              </div>
            </div>
          </div>
        ) : (
          <div style={{ backgroundColor: '#0D2B14', border: '1px solid #1A7A4A', borderRadius: '14px', padding: '32px', textAlign: 'center', marginBottom: '24px' }}>
            <div style={{ fontSize: '40px', marginBottom: '12px' }}>🎯</div>
            <p style={{ color: '#6B7280', fontSize: '15px', margin: '0 0 16px 0' }}>No predictions yet — be the first to call it!</p>
            <a href={authUrl} style={{ display: 'inline-block', backgroundColor: '#1A7A4A', color: 'white', padding: '12px 28px', borderRadius: '8px', textDecoration: 'none', fontWeight: 'bold', fontSize: '14px' }}>
              Make Your Prediction →
            </a>
          </div>
        )}

        {/* FORECASTERS */}
        {predictions.length > 0 && (
          <div style={{ marginBottom: '24px' }}>
            <h2 style={{ fontFamily: 'Georgia, serif', fontSize: '18px', margin: '0 0 4px 0' }}>🎯 Forecasters Who Called It</h2>
            <p style={{ color: '#6B7280', fontSize: '12px', margin: '0 0 16px 0' }}>Predictions locked before kickoff — permanent record</p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {predictions.slice(0, 5).map((p: any, i: number) => {
                const outcome = p.predicted_outcome === 'home' ? home + ' Win'
                  : p.predicted_outcome === 'away' ? away + ' Win' : 'Draw';
                const flag = COUNTRY_FLAGS[p.profiles?.country] || '🌍';
                const hasScore = p.predicted_home_score !== null && p.predicted_away_score !== null;
                return (
                  <a key={i} href={`/u/${p.profiles?.username}`} style={{ backgroundColor: '#0D2B14', border: '1px solid #1A3A1A', borderRadius: '10px', padding: '12px 16px', display: 'flex', alignItems: 'center', gap: '12px', textDecoration: 'none', color: 'inherit' }}>
                    <span style={{ fontSize: '18px' }}>{flag}</span>
                    <div style={{ flex: 1 }}>
                      <div style={{ fontSize: '13px', fontWeight: 'bold', color: '#2E9E5E' }}>
                        @{p.profiles?.username}
                      </div>
                      <div style={{ fontSize: '11px', color: '#6B7280', marginTop: '2px' }}>
                        {outcome}{hasScore ? ` · ${p.predicted_home_score}-${p.predicted_away_score}` : ''} · {p.confidence_pct}% confidence
                      </div>
                    </div>
                    <span style={{ fontSize: '10px', color: '#4B5563', backgroundColor: '#1A3A1A', padding: '2px 8px', borderRadius: '999px' }}>🔒 Locked</span>
                  </a>
                );
              })}
            </div>
          </div>
        )}

        {/* H2H */}
        {h2hMatches.length > 0 && (
          <div style={{ backgroundColor: '#0D2B14', border: '1px solid #1A3A1A', borderRadius: '14px', padding: '20px', marginBottom: '24px' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
              <h2 style={{ fontFamily: 'Georgia, serif', fontSize: '18px', margin: 0 }}>📊 Head to Head</h2>
              <a href={`/tools/h2h?a=${encodeURIComponent(home)}&b=${encodeURIComponent(away)}`} target="_blank" rel="noopener noreferrer" style={{ fontSize: '12px', color: '#2E9E5E', textDecoration: 'none' }}>Full card →</a>
            </div>
            <div style={{ display: 'flex', gap: '8px', marginBottom: '16px' }}>
              <div style={{ flex: 1, textAlign: 'center', backgroundColor: '#0D1F0F', borderRadius: '8px', padding: '10px 4px' }}>
                <div style={{ fontSize: '20px', fontWeight: 'bold', color: '#2E9E5E' }}>{homeWins}</div>
                <div style={{ fontSize: '11px', color: '#6B7280', marginTop: '2px' }}>{home.split(' ')[0]} W</div>
              </div>
              <div style={{ flex: 1, textAlign: 'center', backgroundColor: '#0D1F0F', borderRadius: '8px', padding: '10px 4px' }}>
                <div style={{ fontSize: '20px', fontWeight: 'bold', color: '#9CA3AF' }}>{draws}</div>
                <div style={{ fontSize: '11px', color: '#6B7280', marginTop: '2px' }}>Draws</div>
              </div>
              <div style={{ flex: 1, textAlign: 'center', backgroundColor: '#0D1F0F', borderRadius: '8px', padding: '10px 4px' }}>
                <div style={{ fontSize: '20px', fontWeight: 'bold', color: '#3B82F6' }}>{awayWins}</div>
                <div style={{ fontSize: '11px', color: '#6B7280', marginTop: '2px' }}>{away.split(' ')[0]} W</div>
              </div>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
              {h2hMatches.map((m, i) => {
                const homeIsHome = m.home_team === home;
                const hs = m.home_score ?? 0;
                const as_ = m.away_score ?? 0;
                const homeGoals = homeIsHome ? hs : as_;
                const awayGoals = homeIsHome ? as_ : hs;
                const result = homeGoals > awayGoals ? 'W' : homeGoals < awayGoals ? 'L' : 'D';
                const resultColor = result === 'W' ? '#2E9E5E' : result === 'L' ? '#EF4444' : '#9CA3AF';
                return (
                  <div key={i} style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '12px', padding: '6px 0', borderBottom: i < h2hMatches.length - 1 ? '1px solid #1A3A1A' : 'none' }}>
                    <div style={{ width: '20px', height: '20px', flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      {(homeIsHome ? m.home_team_logo : m.away_team_logo) && (
                        <img src={(homeIsHome ? m.home_team_logo : m.away_team_logo)!} alt={m.home_team} width={18} height={18} style={{ objectFit: 'contain' }} onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }} />
                      )}
                    </div>
                    <span style={{ flex: 1, color: '#D1D5DB', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{m.home_team}</span>
                    <span style={{ color: 'white', fontWeight: 'bold', fontFamily: 'Georgia, serif', fontSize: '13px', flexShrink: 0 }}>{hs} - {as_}</span>
                    <span style={{ flex: 1, color: '#D1D5DB', textAlign: 'right', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{m.away_team}</span>
                    <div style={{ width: '20px', height: '20px', flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      {(homeIsHome ? m.away_team_logo : m.home_team_logo) && (
                        <img src={(homeIsHome ? m.away_team_logo : m.home_team_logo)!} alt={m.away_team} width={18} height={18} style={{ objectFit: 'contain' }} onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }} />
                      )}
                    </div>
                    <span style={{ width: '20px', textAlign: 'center', fontWeight: 'bold', fontSize: '11px', color: resultColor, flexShrink: 0 }}>{result}</span>
                    <span style={{ color: '#4B5563', fontSize: '11px', flexShrink: 0, minWidth: '52px', textAlign: 'right' }}>{h2hDates[i] || ''}</span>
                  </div>
                );
              })}
            </div>
            <a href={`/tools/h2h?a=${encodeURIComponent(home)}&b=${encodeURIComponent(away)}`} target="_blank" rel="noopener noreferrer" style={{ display: 'block', marginTop: '14px', textAlign: 'center', backgroundColor: '#0D1F0F', border: '1px solid #1A3A1A', borderRadius: '8px', padding: '10px', color: '#2E9E5E', fontSize: '13px', fontWeight: 'bold', textDecoration: 'none' }}>
              📤 Generate shareable H2H card →
            </a>
          </div>
        )}

        {h2hMatches.length === 0 && (
          <a href={`/tools/h2h?a=${encodeURIComponent(home)}&b=${encodeURIComponent(away)}`} target="_blank" rel="noopener noreferrer" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', backgroundColor: '#0D2B14', border: '1px solid #1A3A1A', borderRadius: '14px', padding: '16px 20px', marginBottom: '24px', textDecoration: 'none' }}>
            <div>
              <div style={{ color: 'white', fontWeight: 'bold', fontSize: '14px' }}>📊 {home} vs {away} — all-time H2H record</div>
              <div style={{ color: '#6B7280', fontSize: '12px', marginTop: '2px' }}>Win rates · last 5 results · shareable card</div>
            </div>
            <span style={{ color: '#2E9E5E', fontSize: '13px', whiteSpace: 'nowrap', marginLeft: '12px' }}>View →</span>
          </a>
        )}

        {/* SEO CONTENT */}
        <div style={{ backgroundColor: '#0D2B14', border: '1px solid #1A3A1A', borderRadius: '14px', padding: '24px', marginBottom: '24px' }}>
          <h2 style={{ fontFamily: 'Georgia, serif', fontSize: '18px', margin: '0 0 12px 0', color: '#2E9E5E' }}>
            {home} vs {away} — {competition}
          </h2>
          <p style={{ color: '#9CA3AF', fontSize: '14px', lineHeight: '1.8', margin: '0 0 10px 0' }}>
            Football fans worldwide are predicting {home} vs {away} on Flipseer before kickoff. Predictions lock permanently — no editing after the whistle.
          </p>
          <p style={{ color: '#9CA3AF', fontSize: '14px', lineHeight: '1.8', margin: 0 }}>
            Flipseer is a free football prediction platform. No betting. No gambling. Predict exact scores, set your confidence, and build your permanent football reputation across EPL, Champions League, Liga 1, Ghana Premier League and more.
          </p>
        </div>

        {/* MORE LIGA 1 */}
        {relatedMatches.length > 0 && (
          <div style={{ marginBottom: '24px' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px' }}>
              <h2 style={{ fontFamily: 'Georgia, serif', fontSize: '16px', margin: 0 }}>🇮🇩 More Liga 1 Predictions</h2>
              <a href="/predict" style={{ fontSize: '12px', color: '#2E9E5E', textDecoration: 'none' }}>All matches →</a>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {relatedMatches.map((m) => (
                <a key={m.slug} href={`/matches/${m.slug}`} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', backgroundColor: '#0D2B14', border: '1px solid #1A3A1A', borderRadius: '10px', padding: '12px 16px', textDecoration: 'none', color: 'inherit' }}>
                  <span style={{ fontSize: '13px', fontWeight: 600 }}>{m.home_team} vs {m.away_team}</span>
                  <span style={{ fontSize: '11px', color: '#6B7280' }}>Predict →</span>
                </a>
              ))}
            </div>
          </div>
        )}

        {/* CTA */}
        <div style={{ textAlign: 'center', backgroundColor: '#0D2B14', border: '1px solid #1A7A4A', borderRadius: '14px', padding: '28px' }}>
          <div style={{ fontSize: '36px', marginBottom: '12px' }}>⚽</div>
          <h3 style={{ fontFamily: 'Georgia, serif', fontSize: '20px', margin: '0 0 8px 0' }}>
            What&apos;s your call for {home} vs {away}?
          </h3>
          <p style={{ color: '#6B7280', fontSize: '13px', margin: '0 0 16px 0' }}>
            Predict. Lock before kickoff. Build your permanent football record.
          </p>
          <a href={authUrl} style={{ display: 'inline-block', backgroundColor: '#1A7A4A', color: 'white', padding: '14px 32px', borderRadius: '10px', textDecoration: 'none', fontSize: '15px', fontWeight: 'bold' }}>
            Predict Free →
          </a>
          <p style={{ color: '#4B5563', fontSize: '11px', marginTop: '10px' }}>Free forever · No card · No betting</p>
        </div>

      </div>
    </main>
  );
}
