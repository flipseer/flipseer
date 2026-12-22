'use client';
import { useState, useEffect, useCallback, useRef } from 'react';
import { createClient } from '@/lib/supabase-browser';

const supabase = createClient();

const COUNTRY_FLAGS: { [key: string]: string } = {
  'IN': '🇮🇳', 'BR': '🇧🇷', 'AR': '🇦🇷', 'FR': '🇫🇷', 'DE': '🇩🇪',
  'GB': '🏴󠁧󠁢󠁥󠁮󠁧󠁿', 'ES': '🇪🇸', 'PT': '🇵🇹', 'NG': '🇳🇬', 'ID': '🇮🇩',
  'US': '🇺🇸', 'MX': '🇲🇽', 'JP': '🇯🇵', 'MA': '🇲🇦', 'GH': '🇬🇭', 'TR': '🇹🇷',
};

type Props = {
  home: string;
  away: string;
  slug: string;
  match: any;
  predictions: any[];
  communityStats: { home: number; draw: number; away: number; total: number };
  h2hMatches?: any[];
  relatedMatches?: { slug: string; home_team: string; away_team: string; kickoff: string | null }[];
};

type H2HResult = {
  date: string;
  home_team: string;
  away_team: string;
  home_score: number;
  away_score: number;
  competition: string;
};

// ── Share Card ────────────────────────────────────────────────────────────────

function PredictionShareCard({
  home, away, slug, outcome, confidence, homeScore, awayScore,
  actualHome, actualAway, isResult, onClose,
}: {
  home: string; away: string; slug: string;
  outcome: 'home' | 'draw' | 'away';
  confidence: number;
  homeScore?: string | number; awayScore?: string | number;
  actualHome?: number; actualAway?: number;
  isResult?: boolean;
  onClose?: () => void;
}) {
  const [copied, setCopied] = useState(false);

  const outcomeLabel = outcome === 'home' ? `${home} Win` : outcome === 'away' ? `${away} Win` : 'Draw';
  const scoreStr = homeScore !== '' && homeScore !== undefined && awayScore !== '' && awayScore !== undefined
    ? ` · Score: ${homeScore}-${awayScore}` : '';

  let resultLine = '';
  if (isResult && actualHome !== undefined && actualAway !== undefined) {
    const actualOutcome = actualHome > actualAway ? 'home' : actualHome < actualAway ? 'away' : 'draw';
    const correct = actualOutcome === outcome;
    resultLine = correct ? '✅ Called it!' : '❌ Didn\'t land — but it\'s on record';
  }

  const shareUrl = `https://flipseer.com/matches/${slug}`;
  const shareText = isResult
    ? `⚽ ${home} ${actualHome}-${actualAway} ${away}\n🎯 I predicted: ${outcomeLabel}${scoreStr} · ${confidence}% confidence\n${resultLine}\nCheck my Flipseer record → ${shareUrl}`
    : `⚽ Just locked my prediction: ${home} vs ${away}\n🎯 ${outcomeLabel}${scoreStr} · ${confidence}% confidence\nLock yours before kickoff → ${shareUrl}\n\nFree. No betting. #Flipseer`;

  const handleCopy = () => {
    navigator.clipboard.writeText(shareUrl).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div style={{
      backgroundColor: '#071A09', border: '2px solid #2E9E5E', borderRadius: '14px',
      padding: '24px', marginBottom: '24px', position: 'relative',
    }}>
      {onClose && (
        <button onClick={onClose} style={{
          position: 'absolute', top: '12px', right: '14px',
          background: 'none', border: 'none', color: '#4B5563', cursor: 'pointer', fontSize: '18px',
        }}>×</button>
      )}
      <div style={{ textAlign: 'center', marginBottom: '16px' }}>
        <div style={{ fontSize: '36px', marginBottom: '8px' }}>
          {isResult ? (resultLine.startsWith('✅') ? '🏆' : '💪') : '🔒'}
        </div>
        <div style={{ fontSize: '17px', fontWeight: 'bold', color: '#2E9E5E', marginBottom: '4px' }}>
          {isResult ? resultLine || 'Prediction on record' : 'Prediction Locked!'}
        </div>
        <div style={{ fontSize: '13px', color: '#9CA3AF' }}>
          <strong style={{ color: 'white' }}>{outcomeLabel}</strong>
          {scoreStr && <span> · Score: {homeScore}-{awayScore}</span>}
          {' '}· {confidence}% confidence
        </div>
        {isResult && actualHome !== undefined && (
          <div style={{ marginTop: '8px', fontSize: '12px', color: '#6B7280' }}>
            Final result: {home} {actualHome}–{actualAway} {away}
          </div>
        )}
      </div>

      <div style={{ display: 'flex', gap: '8px' }}>
        <a
          href={`https://wa.me/?text=${encodeURIComponent(shareText)}`}
          target="_blank" rel="noopener noreferrer"
          style={{
            flex: 1, display: 'block', textAlign: 'center',
            backgroundColor: '#25D366', color: 'white', padding: '12px',
            borderRadius: '10px', textDecoration: 'none', fontSize: '14px', fontWeight: 'bold',
          }}
        >
          📱 WhatsApp
        </a>
        <a
          href={`https://twitter.com/intent/tweet?text=${encodeURIComponent(shareText)}`}
          target="_blank" rel="noopener noreferrer"
          style={{
            flex: 1, display: 'block', textAlign: 'center',
            backgroundColor: '#000', color: 'white', padding: '12px',
            borderRadius: '10px', textDecoration: 'none', fontSize: '14px', fontWeight: 'bold',
          }}
        >
          𝕏 Post
        </a>
        <button onClick={handleCopy} style={{
          flex: 1, padding: '12px', borderRadius: '10px',
          backgroundColor: 'transparent', border: '1px solid #1A7A4A',
          color: copied ? '#2E9E5E' : '#9CA3AF', fontSize: '14px', fontWeight: 'bold', cursor: 'pointer',
        }}>
          {copied ? '✅ Copied' : '🔗 Copy'}
        </button>
      </div>

      {!isResult && (
        <p style={{ fontSize: '11px', color: '#4B5563', textAlign: 'center', marginTop: '10px', marginBottom: 0 }}>
          Permanently on record. Good luck! ⚽
        </p>
      )}
    </div>
  );
}

// ── Soft-auth prediction widget ──────────────────────────────────────────────

function SoftAuthPredict({ match, home, away, slug }: { match: any; home: string; away: string; slug: string }) {
  const STORAGE_KEY = `flip_pred_${slug}`;

  const [outcome, setOutcome] = useState<'home' | 'draw' | 'away' | null>(null);
  const [homeScore, setHomeScore] = useState('');
  const [awayScore, setAwayScore] = useState('');
  const [confidence, setConfidence] = useState(60);
  const [displayConfidence, setDisplayConfidence] = useState(60); // for immediate visual feedback
  const [showModal, setShowModal] = useState(false);
  const [authMode, setAuthMode] = useState<'signup' | 'login'>('signup');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState('');
  const [authLoading, setAuthLoading] = useState(false);
  const [locked, setLocked] = useState(false);
  const [lockedOutcome, setLockedOutcome] = useState<'home' | 'draw' | 'away' | null>(null);
  const [submitError, setSubmitError] = useState('');
  const [cachedSession, setCachedSession] = useState<any>(null);
  const [lockLoading, setLockLoading] = useState(false);
  const confidenceDebounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Pre-fetch session on mount so Lock button is instant
  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setCachedSession(session);
    });
  }, []);

  // Restore any previous selection from localStorage
  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed.outcome) setOutcome(parsed.outcome);
        if (parsed.homeScore !== undefined) setHomeScore(parsed.homeScore);
        if (parsed.awayScore !== undefined) setAwayScore(parsed.awayScore);
        if (parsed.confidence) {
          setConfidence(parsed.confidence);
          setDisplayConfidence(parsed.confidence);
        }
      }
    } catch (_) {}
  }, [STORAGE_KEY]);

  // Save selection to localStorage whenever it changes
  useEffect(() => {
    if (!outcome) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ outcome, homeScore, awayScore, confidence }));
    } catch (_) {}
  }, [outcome, homeScore, awayScore, confidence, STORAGE_KEY]);

  // Debounced confidence update — visual is instant, state update is debounced
  const handleConfidenceChange = useCallback((val: number) => {
    setDisplayConfidence(val); // instant visual
    if (confidenceDebounceRef.current) clearTimeout(confidenceDebounceRef.current);
    confidenceDebounceRef.current = setTimeout(() => {
      setConfidence(val);
    }, 100);
  }, []);

  const confidenceLabel = displayConfidence >= 80 ? '×1.4 multiplier' : displayConfidence >= 60 ? '×1.2 multiplier' : displayConfidence >= 40 ? '×1.0' : '×0.8 multiplier';
  const confidenceColor = displayConfidence >= 80 ? '#2E9E5E' : displayConfidence >= 60 ? '#F59E0B' : displayConfidence >= 40 ? '#9CA3AF' : '#EF4444';

  const submitPrediction = async (session: any) => {
    setSubmitError('');
    const token = session?.access_token;
    if (!token || !match?.id) return;

    const body: any = {
      match_id: match.id,
      predicted_outcome: outcome,
      confidence_pct: confidence,
    };
    if (homeScore !== '' && awayScore !== '') {
      body.predicted_home_score = parseInt(homeScore);
      body.predicted_away_score = parseInt(awayScore);
    }

    const res = await fetch('/api/predict', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify(body),
    });
    const data = await res.json();

    if (data.success) {
      setLocked(true);
      setLockedOutcome(outcome);
      setShowModal(false);
      try { window.dispatchEvent(new Event('flipseer:prediction-saved')); } catch (_) {}
      try { localStorage.removeItem(STORAGE_KEY); } catch (_) {}
    } else {
      setSubmitError(data.error || 'Failed to save. Try again.');
    }
  };

  const handleLock = async () => {
    if (!outcome || lockLoading) return;
    setSubmitError('');
    setLockLoading(true);

    try {
      // Use cached session for instant response — no network call on click
      if (cachedSession) {
        await submitPrediction(cachedSession);
      } else {
        // Fallback: re-check session (handles edge case of session expiry)
        const { data: { session } } = await supabase.auth.getSession();
        if (session) {
          setCachedSession(session);
          await submitPrediction(session);
        } else {
          setShowModal(true);
        }
      }
    } finally {
      setLockLoading(false);
    }
  };

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthLoading(true);
    setAuthError('');

    let session: any = null;

    if (authMode === 'signup') {
      const { data, error } = await supabase.auth.signUp({ email, password });
      if (error) { setAuthError(error.message); setAuthLoading(false); return; }
      session = data.session;
      if (!session) {
        setAuthError('Check your email to confirm your account, then come back and log in.');
        setAuthLoading(false);
        return;
      }
    } else {
      const { data, error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) { setAuthError(error.message); setAuthLoading(false); return; }
      session = data.session;
    }

    if (session) {
      setCachedSession(session);
      await submitPrediction(session);
    }
    setAuthLoading(false);
  };

  // After successful lock — show share card
  if (locked && lockedOutcome) {
    return (
      <PredictionShareCard
        home={home} away={away} slug={slug}
        outcome={lockedOutcome}
        confidence={confidence}
        homeScore={homeScore} awayScore={awayScore}
        isResult={false}
      />
    );
  }

  return (
    <>
      <div style={{ backgroundColor: '#0D2B14', border: '1px solid #1A7A4A', borderRadius: '14px', padding: '24px', marginBottom: '24px' }}>
        <h2 style={{ fontFamily: 'Georgia, serif', fontSize: '18px', margin: '0 0 6px 0' }}>⚽ Your Prediction</h2>
        <p style={{ color: '#6B7280', fontSize: '12px', margin: '0 0 20px 0' }}>Pick before kickoff — locks permanently. No betting.</p>

        {/* Outcome buttons */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '8px', marginBottom: '20px' }}>
          {(['home', 'draw', 'away'] as const).map((o) => {
            const label = o === 'home' ? home : o === 'away' ? away : 'Draw';
            const selected = outcome === o;
            return (
              <button key={o} onClick={() => setOutcome(o)} style={{
                padding: '14px 8px', borderRadius: '10px', border: selected ? '2px solid #2E9E5E' : '1px solid #1A3A1A',
                backgroundColor: selected ? '#071A09' : '#061008', color: selected ? '#2E9E5E' : '#9CA3AF',
                fontWeight: selected ? 700 : 400, fontSize: '13px', cursor: 'pointer',
                transition: 'all 0.15s ease', textAlign: 'center',
              }}>
                {label}
              </button>
            );
          })}
        </div>

        {/* Score (optional) */}
        <div style={{ marginBottom: '20px' }}>
          <div style={{ fontSize: '11px', color: '#4B5563', marginBottom: '8px', letterSpacing: '1px', textTransform: 'uppercase' }}>
            Exact Score (optional — +55 pts bonus)
          </div>
          <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
            <input type="number" min={0} max={20} placeholder="0" value={homeScore}
              onChange={e => setHomeScore(e.target.value)}
              style={{ width: '60px', textAlign: 'center', padding: '10px', borderRadius: '8px', border: '1px solid #1A3A1A', backgroundColor: '#061008', color: 'white', fontSize: '16px' }} />
            <span style={{ color: '#4B5563', fontWeight: 'bold' }}>–</span>
            <input type="number" min={0} max={20} placeholder="0" value={awayScore}
              onChange={e => setAwayScore(e.target.value)}
              style={{ width: '60px', textAlign: 'center', padding: '10px', borderRadius: '8px', border: '1px solid #1A3A1A', backgroundColor: '#061008', color: 'white', fontSize: '16px' }} />
            <span style={{ fontSize: '12px', color: '#4B5563', marginLeft: '4px' }}>{home} – {away}</span>
          </div>
        </div>

        {/* Confidence */}
        <div style={{ marginBottom: '24px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
            <span style={{ fontSize: '11px', color: '#4B5563', letterSpacing: '1px', textTransform: 'uppercase' }}>Confidence</span>
            <span style={{ fontSize: '13px', fontWeight: 'bold', color: confidenceColor }}>{displayConfidence}% <span style={{ fontSize: '11px', color: '#4B5563' }}>({confidenceLabel})</span></span>
          </div>
          <input type="range" min={1} max={100} value={displayConfidence}
            onChange={e => handleConfidenceChange(Number(e.target.value))}
            style={{ width: '100%', accentColor: '#2E9E5E' }} />
        </div>

        {submitError && (
          <div style={{ backgroundColor: 'rgba(239,68,68,0.1)', border: '1px solid #EF4444', borderRadius: '8px', padding: '10px 14px', marginBottom: '16px', fontSize: '13px', color: '#EF4444' }}>
            {submitError}
          </div>
        )}

        {/* Lock button */}
        <button onClick={handleLock} disabled={!outcome || lockLoading} style={{
          width: '100%', padding: '16px', borderRadius: '10px',
          backgroundColor: outcome ? '#2E9E5E' : '#1A3A1A',
          color: outcome ? 'white' : '#4B5563',
          border: 'none', fontSize: '15px', fontWeight: 'bold',
          cursor: outcome && !lockLoading ? 'pointer' : 'not-allowed',
          transition: 'all 0.15s ease',
          opacity: lockLoading ? 0.8 : 1,
        }}>
          {lockLoading ? 'Saving...' : outcome ? '🔒 Lock My Prediction →' : 'Pick an outcome above'}
        </button>
        <p style={{ fontSize: '11px', color: '#4B5563', textAlign: 'center', marginTop: '10px' }}>
          Free forever · No card · Locks at kickoff
        </p>
      </div>

      {/* Auth modal */}
      {showModal && (
        <div style={{
          position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.85)', zIndex: 1000,
          display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px',
        }} onClick={e => { if (e.target === e.currentTarget) setShowModal(false); }}>
          <div style={{
            backgroundColor: '#0D1F0F', border: '1px solid #1A7A4A', borderRadius: '16px',
            padding: '32px 28px', width: '100%', maxWidth: '400px',
          }}>
            <div style={{ textAlign: 'center', marginBottom: '24px' }}>
              <div style={{ fontSize: '36px', marginBottom: '10px' }}>🔒</div>
              <h3 style={{ fontFamily: 'Georgia, serif', fontSize: '20px', margin: '0 0 8px 0' }}>Save your prediction</h3>
              <p style={{ color: '#6B7280', fontSize: '13px', margin: 0 }}>
                Your pick: <strong style={{ color: '#2E9E5E' }}>
                  {outcome === 'home' ? `${home} Win` : outcome === 'away' ? `${away} Win` : 'Draw'}
                </strong> · {confidence}% confidence
                {homeScore && awayScore ? ` · ${homeScore}-${awayScore}` : ''}
              </p>
            </div>

            {/* Toggle */}
            <div style={{ display: 'flex', backgroundColor: '#061008', borderRadius: '8px', padding: '3px', marginBottom: '20px' }}>
              {(['signup', 'login'] as const).map(mode => (
                <button key={mode} onClick={() => { setAuthMode(mode); setAuthError(''); }} style={{
                  flex: 1, padding: '8px', borderRadius: '6px', border: 'none', fontSize: '13px',
                  backgroundColor: authMode === mode ? '#1A7A4A' : 'transparent',
                  color: authMode === mode ? 'white' : '#6B7280', cursor: 'pointer', fontWeight: authMode === mode ? 700 : 400,
                }}>
                  {mode === 'signup' ? 'Create Account' : 'Log In'}
                </button>
              ))}
            </div>

            <form onSubmit={handleAuth}>
              <input type="email" placeholder="Email" value={email} onChange={e => setEmail(e.target.value)} required
                style={{ width: '100%', padding: '12px 14px', borderRadius: '8px', border: '1px solid #1A3A1A', backgroundColor: '#061008', color: 'white', fontSize: '14px', marginBottom: '10px', boxSizing: 'border-box' }} />
              <input type="password" placeholder="Password" value={password} onChange={e => setPassword(e.target.value)} required
                style={{ width: '100%', padding: '12px 14px', borderRadius: '8px', border: '1px solid #1A3A1A', backgroundColor: '#061008', color: 'white', fontSize: '14px', marginBottom: '16px', boxSizing: 'border-box' }} />

              {authError && (
                <div style={{ backgroundColor: 'rgba(239,68,68,0.1)', border: '1px solid #EF4444', borderRadius: '8px', padding: '10px 14px', marginBottom: '14px', fontSize: '13px', color: '#EF4444' }}>
                  {authError}
                </div>
              )}

              <button type="submit" disabled={authLoading} style={{
                width: '100%', padding: '14px', borderRadius: '10px',
                backgroundColor: '#2E9E5E', color: 'white', border: 'none',
                fontSize: '15px', fontWeight: 'bold', cursor: authLoading ? 'not-allowed' : 'pointer',
                opacity: authLoading ? 0.7 : 1,
              }}>
                {authLoading ? 'Saving...' : authMode === 'signup' ? '🔒 Lock My Prediction' : '🔒 Log In & Lock'}
              </button>
            </form>

            <p style={{ fontSize: '11px', color: '#4B5563', textAlign: 'center', marginTop: '14px' }}>
              Free forever · No card · Your prediction is saved after {authMode === 'signup' ? 'signing up' : 'logging in'}
            </p>
          </div>
        </div>
      )}
    </>
  );
}

// ── Result Share Card loader (for completed matches) ─────────────────────────

function ResultShareCard({ home, away, slug, actualHome, actualAway }: {
  home: string; away: string; slug: string; actualHome: number; actualAway: number;
}) {
  const [myPred, setMyPred] = useState<{ outcome: 'home' | 'draw' | 'away'; confidence: number; homeScore?: number; awayScore?: number } | null>(null);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    const load = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) return;

      const { data } = await supabase
        .from('predictions')
        .select('predicted_outcome, confidence_pct, predicted_home_score, predicted_away_score, match_id')
        .eq('user_id', session.user.id)
        .order('created_at', { ascending: false })
        .limit(20);

      if (!data) return;
      const STORAGE_KEY = `flip_pred_${slug}_result`;
      try {
        const cached = localStorage.getItem(STORAGE_KEY);
        if (cached) { setDismissed(true); return; }
      } catch (_) {}
    };
    load();
  }, [slug]);

  if (dismissed || !myPred) return null;
  return (
    <PredictionShareCard
      home={home} away={away} slug={slug}
      outcome={myPred.outcome} confidence={myPred.confidence}
      homeScore={myPred.homeScore} awayScore={myPred.awayScore}
      actualHome={actualHome} actualAway={actualAway}
      isResult={true}
      onClose={() => {
        setDismissed(true);
        try { localStorage.setItem(`flip_pred_${slug}_result`, '1'); } catch (_) {}
      }}
    />
  );
}

// Cleaner version that receives match.id from parent
function ResultShareCardById({ matchId, home, away, slug, actualHome, actualAway }: {
  matchId: number; home: string; away: string; slug: string;
  actualHome: number; actualAway: number;
}) {
  const [myPred, setMyPred] = useState<{ outcome: 'home' | 'draw' | 'away'; confidence: number; homeScore?: number; awayScore?: number } | null>(null);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    const DISMISSED_KEY = `flip_result_shown_${slug}`;
    try {
      if (localStorage.getItem(DISMISSED_KEY)) { setDismissed(true); return; }
    } catch (_) {}

    const load = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) return;

      const { data } = await supabase
        .from('predictions')
        .select('predicted_outcome, confidence_pct, predicted_home_score, predicted_away_score')
        .eq('user_id', session.user.id)
        .eq('match_id', matchId)
        .maybeSingle();

      if (data) {
        setMyPred({
          outcome: data.predicted_outcome as 'home' | 'draw' | 'away',
          confidence: data.confidence_pct,
          homeScore: data.predicted_home_score ?? undefined,
          awayScore: data.predicted_away_score ?? undefined,
        });
      }
    };
    load();
  }, [matchId, slug]);

  if (dismissed || !myPred) return null;

  return (
    <PredictionShareCard
      home={home} away={away} slug={slug}
      outcome={myPred.outcome} confidence={myPred.confidence}
      homeScore={myPred.homeScore} awayScore={myPred.awayScore}
      actualHome={actualHome} actualAway={actualAway}
      isResult={true}
      onClose={() => {
        setDismissed(true);
        try { localStorage.setItem(`flip_result_shown_${slug}`, '1'); } catch (_) {}
      }}
    />
  );
}

// ── Main component ───────────────────────────────────────────────────────────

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

  // Use server-fetched H2H data, mapped to display format
  const h2h: H2HResult[] = h2hMatches.map((m: any) => ({
    date: m.kickoff,
    home_team: m.home_team,
    away_team: m.away_team,
    home_score: m.home_score ?? 0,
    away_score: m.away_score ?? 0,
    competition: m.competition?.replace(/ 202\d\/\d\d$/, '') || '',
  }));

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
  // On finished/live pages the first 2 related matches are already shown in the "predict the next" card above
  const moreMatches = isUpcoming ? relatedMatches : relatedMatches.slice(2)

  const displayHomeScore = liveScore?.home ?? match?.home_score ?? 0;
  const displayAwayScore = liveScore?.away ?? match?.away_score ?? 0;

  const competition = match?.competition?.replace(' 2026/27', '') || 'Football';

  const shareText = `⚽ ${home} vs ${away} — ${competition}\n\n${communityStats.total > 0 ? `${homePct}% predict ${home} win · ${drawPct}% Draw · ${awayPct}% ${away} win\n\n` : ''}What's your prediction? → flipseer.com/matches/${slug}\n\nFree. No betting. Pure football. #Flipseer`;

  const formatKickoff = (kickoff: string) => {
    if (!kickoff) return '';
    const utc = kickoff.endsWith('Z') ? kickoff : kickoff.replace(' ', 'T') + 'Z';
    return new Date(utc).toLocaleString('en-GB', {
      day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit', hour12: true,
    });
  };

  const formatH2hDate = (kickoff: string) => {
    if (!kickoff) return '';
    const utc = kickoff.endsWith('Z') ? kickoff : kickoff.replace(' ', 'T') + 'Z';
    return new Date(utc).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: '2-digit' });
  };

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

  const homeLogo = match?.home_team_logo;
  const awayLogo = match?.away_team_logo;

  return (
    <main style={{ backgroundColor: '#0D1F0F', minHeight: '100vh', fontFamily: 'Arial, sans-serif', color: 'white', paddingBottom: '60px' }}>

      {/* HERO */}
      <div style={{ background: 'linear-gradient(180deg, #0D2B14 0%, #0D1F0F 100%)', padding: '48px 20px 32px', textAlign: 'center', borderBottom: '1px solid #1A3A1A' }}>
        <p style={{ fontSize: '11px', color: '#2E9E5E', fontWeight: 'bold', letterSpacing: '3px', marginBottom: '20px' }}>
          FLIPSEER · FOOTBALL REPUTATION {match?.competition ? '· ' + competition : ''}
        </p>

        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '12px', marginBottom: '20px', flexWrap: 'nowrap' }}>
          {/* Home side */}
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '8px', flex: 1, minWidth: '80px' }}>
            {homeLogo
              ? <img src={homeLogo} alt={home} width={48} height={48} style={{ objectFit: 'contain' }} onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }} />
              : <span style={{ fontSize: '36px' }}>⚽</span>
            }
            <h2 style={{ fontFamily: 'Georgia, serif', fontSize: 'clamp(13px, 3.2vw, 28px)', margin: 0, textAlign: 'center' }}>{home}</h2>
          </div>

          {/* Score / vs */}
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
              <div style={{ fontSize: '22px', color: '#4B5563', fontWeight: 'bold', padding: '0 8px' }}>vs</div>
            )}
            {match?.kickoff && !isCompleted && !isLive && (
              <div style={{ fontSize: '11px', color: '#6B7280', marginTop: '8px', whiteSpace: 'nowrap' }}>{formatKickoff(match.kickoff)}</div>
            )}
          </div>

          {/* Away side */}
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '8px', flex: 1, minWidth: '80px' }}>
            {awayLogo
              ? <img src={awayLogo} alt={away} width={48} height={48} style={{ objectFit: 'contain' }} onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }} />
              : <span style={{ fontSize: '36px' }}>⚽</span>
            }
            <h2 style={{ fontFamily: 'Georgia, serif', fontSize: 'clamp(13px, 3.2vw, 28px)', margin: 0, textAlign: 'center' }}>{away}</h2>
          </div>
        </div>

        <div style={{ marginBottom: '20px' }}>
          {isCompleted && <span style={{ backgroundColor: '#1A3A1A', color: '#6B7280', padding: '4px 14px', borderRadius: '999px', fontSize: '12px' }}>Match Completed</span>}
          {isLive && <span style={{ backgroundColor: 'rgba(239,68,68,0.15)', color: '#EF4444', padding: '4px 14px', borderRadius: '999px', fontSize: '12px', border: '1px solid #EF4444' }}>🔴 Live Now</span>}
          {isUpcoming && <span style={{ backgroundColor: 'rgba(46,158,94,0.15)', color: '#2E9E5E', padding: '4px 14px', borderRadius: '999px', fontSize: '12px', border: '1px solid #2E9E5E' }}>🟢 Upcoming</span>}
        </div>

        <div style={{ display: 'flex', gap: '10px', justifyContent: 'center', flexWrap: 'wrap' }}>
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

        {/* RESULT SHARE CARD — completed matches, logged-in users */}
        {isCompleted && match?.id && (
          <ResultShareCardById
            matchId={match.id}
            home={home} away={away} slug={slug}
            actualHome={displayHomeScore}
            actualAway={displayAwayScore}
          />
        )}

        {/* NEXT MATCH — completed/live pages: give visitors something to predict */}
        {!isUpcoming && relatedMatches.length > 0 && (
          <div style={{ backgroundColor: '#0D2B14', border: '1px solid #2E9E5E', borderRadius: '14px', padding: '20px', marginBottom: '24px' }}>
            <div style={{ fontSize: '11px', color: '#2E9E5E', fontWeight: 'bold', letterSpacing: '2px', marginBottom: '6px' }}>
              {isCompleted ? 'THIS ONE IS DONE — PREDICT THE NEXT' : 'PREDICT THE NEXT MATCH'}
            </div>
            <p style={{ color: '#6B7280', fontSize: '12px', margin: '0 0 14px 0' }}>
              Free. Locks at kickoff. No betting.
            </p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {relatedMatches.slice(0, 2).map((m, i) => (
                <a key={i} href={`/matches/${m.slug}`} style={{
                  display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '12px',
                  padding: '14px 16px', backgroundColor: '#071A09', border: '1px solid #1A7A4A',
                  borderRadius: '10px', textDecoration: 'none',
                }}>
                  <span style={{ minWidth: 0 }}>
                    <span style={{ display: 'block', fontSize: '14px', color: 'white', fontWeight: 'bold' }}>
                      {m.home_team} vs {m.away_team}
                    </span>
                    {m.kickoff && (
                      <span style={{ display: 'block', fontSize: '11px', color: '#6B7280', marginTop: '2px' }}>
                        {formatKickoff(m.kickoff)}
                      </span>
                    )}
                  </span>
                  <span style={{
                    backgroundColor: '#2E9E5E', color: 'white', padding: '8px 14px', borderRadius: '8px',
                    fontSize: '13px', fontWeight: 'bold', whiteSpace: 'nowrap', flexShrink: 0,
                  }}>
                    Predict →
                  </span>
                </a>
              ))}
            </div>
          </div>
        )}

        {/* SOFT-AUTH PREDICT — only for upcoming matches */}
        {isUpcoming && (
          <SoftAuthPredict match={match} home={home} away={away} slug={slug} />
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

        {/* INLINE H2H — Last 5 meetings */}
        {h2h.length > 0 && (
          <div style={{ backgroundColor: '#0D2B14', border: '1px solid #1A3A1A', borderRadius: '14px', padding: '20px', marginBottom: '24px' }}>
            <h2 style={{ fontFamily: 'Georgia, serif', fontSize: '18px', margin: '0 0 4px 0' }}>
              🔁 Last {h2h.length} Meetings
            </h2>
            <p style={{ color: '#6B7280', fontSize: '12px', margin: '0 0 16px 0' }}>{home} vs {away} — head to head history</p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {h2h.map((m, i) => {
                const homeIsHome = m.home_team.toLowerCase() === home.toLowerCase();
                const teamScore = homeIsHome ? m.home_score : m.away_score;
                const oppScore = homeIsHome ? m.away_score : m.home_score;
                const result = teamScore > oppScore ? 'W' : teamScore < oppScore ? 'L' : 'D';
                const resultColor = result === 'W' ? '#2E9E5E' : result === 'L' ? '#EF4444' : '#9CA3AF';
                return (
                  <div key={i} style={{ display: 'flex', alignItems: 'center', gap: '10px', padding: '8px 12px', backgroundColor: '#061008', borderRadius: '8px' }}>
                    <span style={{ fontSize: '10px', color: '#4B5563', minWidth: '52px', flexShrink: 0 }}>{formatH2hDate(m.date)}</span>
                    <span style={{ flex: 1, fontSize: '12px', color: '#9CA3AF', textAlign: 'right' }}>{m.home_team}</span>
                    <span style={{ fontSize: '14px', fontWeight: 'bold', color: 'white', minWidth: '48px', textAlign: 'center', flexShrink: 0 }}>
                      {m.home_score} - {m.away_score}
                    </span>
                    <span style={{ flex: 1, fontSize: '12px', color: '#9CA3AF' }}>{m.away_team}</span>
                    <span style={{ fontSize: '11px', fontWeight: 'bold', color: resultColor, minWidth: '14px', flexShrink: 0 }}>{result}</span>
                  </div>
                );
              })}
            </div>
            <p style={{ fontSize: '10px', color: '#4B5563', margin: '12px 0 0 0' }}>
              W/L/D from {home}&apos;s perspective
            </p>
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
          isUpcoming ? null : (
            <div style={{ backgroundColor: '#0D2B14', border: '1px solid #1A7A4A', borderRadius: '14px', padding: '32px', textAlign: 'center', marginBottom: '24px' }}>
              <div style={{ fontSize: '40px', marginBottom: '12px' }}>🎯</div>
              <p style={{ color: '#6B7280', fontSize: '15px', margin: '0 0 16px 0' }}>{isCompleted ? 'Nobody predicted this match before kickoff.' : 'Predictions are locked — this match has kicked off.'}</p>
            </div>
          )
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
                  <div key={i} style={{ backgroundColor: '#0D2B14', border: '1px solid #1A3A1A', borderRadius: '10px', padding: '12px 16px', display: 'flex', alignItems: 'center', gap: '12px' }}>
                    <span style={{ fontSize: '18px' }}>{flag}</span>
                    <div style={{ flex: 1 }}>
                      <a href={`/u/${p.profiles?.username}?ref=match_page`} style={{ fontSize: '13px', fontWeight: 'bold', color: '#2E9E5E', textDecoration: 'none' }}>
                        @{p.profiles?.username}
                      </a>
                      <div style={{ fontSize: '11px', color: '#6B7280', marginTop: '2px' }}>
                        {outcome}{hasScore ? ` · ${p.predicted_home_score}-${p.predicted_away_score}` : ''} · {p.confidence_pct}% confidence
                      </div>
                    </div>
                    <span style={{ fontSize: '10px', color: '#4B5563', backgroundColor: '#1A3A1A', padding: '2px 8px', borderRadius: '999px' }}>🔒 Locked</span>
                  </div>
                );
              })}
            </div>
          </div>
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

        {/* RELATED MATCHES — internal linking */}
        {moreMatches.length > 0 && (
          <div style={{ backgroundColor: '#0D2B14', border: '1px solid #1A3A1A', borderRadius: '14px', padding: '20px', marginBottom: '24px' }}>
            <h2 style={{ fontFamily: 'Georgia, serif', fontSize: '16px', margin: '0 0 14px 0' }}>🗓️ More Upcoming Matches</h2>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {moreMatches.map((m, i) => (
                <a key={i} href={`/matches/${m.slug}`} style={{
                  display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                  padding: '10px 12px', backgroundColor: '#061008', borderRadius: '8px',
                  textDecoration: 'none',
                }}>
                  <span style={{ fontSize: '13px', color: '#9CA3AF' }}>{m.home_team} vs {m.away_team}</span>
                  {m.kickoff && (
                    <span style={{ fontSize: '11px', color: '#4B5563' }}>
                      {new Date(m.kickoff.endsWith('Z') ? m.kickoff : m.kickoff.replace(' ', 'T') + 'Z')
                        .toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}
                    </span>
                  )}
                </a>
              ))}
            </div>
          </div>
        )}

        {/* BOTTOM CTA — only for non-upcoming (completed/live) */}
        {!isUpcoming && (
          <div style={{ textAlign: 'center', backgroundColor: '#0D2B14', border: '1px solid #1A7A4A', borderRadius: '14px', padding: '28px' }}>
            <div style={{ fontSize: '36px', marginBottom: '12px' }}>⚽</div>
            <h3 style={{ fontFamily: 'Georgia, serif', fontSize: '20px', margin: '0 0 8px 0' }}>
              Build your Football Reputation
            </h3>
            <p style={{ color: '#6B7280', fontSize: '13px', margin: '0 0 16px 0' }}>
              Predict. Lock before kickoff. Build your permanent football record.
            </p>
            <a href="/predict" style={{ display: 'inline-block', backgroundColor: '#1A7A4A', color: 'white', padding: '14px 32px', borderRadius: '10px', textDecoration: 'none', fontSize: '15px', fontWeight: 'bold' }}>
              Predict Free →
            </a>
            <p style={{ color: '#4B5563', fontSize: '11px', marginTop: '10px' }}>Free forever · No card · No betting</p>
          </div>
        )}

      </div>
    </main>
  );
}
