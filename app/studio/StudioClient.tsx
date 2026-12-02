'use client';

import { useState, useMemo } from 'react';

type Match = {
  id: string;
  home_team: string;
  away_team: string;
  competition: string;
  kickoff: string | null;
  slug: string | null;
};

type Brief = {
  id: string;
  match_label: string;
  competition: string;
  created_at: string;
  credits_used: number;
};

type Props = {
  profile: any;
  creditsUsed: number;
  creditsTotal: number;
  recentBriefs: Brief[];
  matches: Match[];
  userId: string;
};

const COMP_COLOR: Record<string, string> = {
  'Premier League': '#8B5CF6',
  'UEFA Champions League': '#F59E0B',
  'Liga 1': '#2ECC71',
  'Indian Super League': '#EF4444',
  'Ghana Premier League': '#F97316',
};

function compColor(comp: string) {
  for (const key of Object.keys(COMP_COLOR)) {
    if (comp?.includes(key)) return COMP_COLOR[key];
  }
  return '#6B7280';
}

export default function StudioClient({
  profile,
  creditsUsed,
  creditsTotal,
  recentBriefs,
  matches,
  userId,
}: Props) {
  const [screen, setScreen] = useState<'dashboard' | 'generate' | 'result'>('dashboard');
  const [selectedMatchId, setSelectedMatchId] = useState<string>(matches[0]?.id || '');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState<{ social: string; newsletter: string; brief: string } | null>(null);
  const [activeTab, setActiveTab] = useState<'social' | 'newsletter' | 'brief'>('social');
  const [copied, setCopied] = useState(false);
  const [currentCredits, setCurrentCredits] = useState(creditsUsed);

  const creditsLeft = creditsTotal - currentCredits;
  const selectedMatch = useMemo(() => matches.find(m => m.id === selectedMatchId), [matches, selectedMatchId]);

  // Group matches by competition
  const grouped = useMemo(() => {
    const g: Record<string, Match[]> = {};
    matches.forEach(m => {
      const c = m.competition || 'Other';
      if (!g[c]) g[c] = [];
      g[c].push(m);
    });
    return g;
  }, [matches]);

  async function generate() {
    if (!selectedMatch) return;
    if (creditsLeft <= 0) {
      setError('No credits left this month. Resets on the 1st.');
      return;
    }
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/studio/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          matchId: selectedMatch.id,
          homeTeam: selectedMatch.home_team,
          awayTeam: selectedMatch.away_team,
          competition: selectedMatch.competition,
          kickoff: selectedMatch.kickoff,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Generation failed');
        return;
      }
      setResult({ social: data.social, newsletter: data.newsletter, brief: data.brief });
      setCurrentCredits(data.creditsUsed);
      setActiveTab('social');
      setScreen('result');
    } catch {
      setError('Network error. Try again.');
    } finally {
      setLoading(false);
    }
  }

  function copyContent() {
    const text = result?.[activeTab] || '';
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  }

  const tabLabel: Record<string, string> = { social: 'Social Hook', newsletter: 'Newsletter', brief: 'Research Brief' };

  const styles: Record<string, React.CSSProperties> = {
    page: { backgroundColor: '#050C0A', minHeight: '100vh', color: '#E8F0EA', fontFamily: "'Inter', system-ui, sans-serif", fontSize: 14 },
    topbar: { backgroundColor: '#0A1510', borderBottom: '1px solid #1A2E20', padding: '0 24px', height: 56, display: 'flex', alignItems: 'center', justifyContent: 'space-between', position: 'sticky' as const, top: 0, zIndex: 10 },
    topLeft: { display: 'flex', alignItems: 'center', gap: 12 },
    logoMark: { fontFamily: "'Space Grotesk', sans-serif", fontSize: 11, fontWeight: 700, letterSpacing: 3, color: '#2ECC71', textTransform: 'uppercase' as const },
    logoSub: { fontSize: 9, letterSpacing: 2, color: '#4A6450', textTransform: 'uppercase' as const },
    creditsChip: { display: 'flex', alignItems: 'center', gap: 6, padding: '5px 12px', backgroundColor: '#0E1C14', border: '1px solid #1A2E20', borderRadius: 8, fontSize: 12, fontFamily: 'monospace' },
    content: { maxWidth: 720, margin: '0 auto', padding: '28px 20px 60px' },
    card: { backgroundColor: '#0E1C14', border: '1px solid #1A2E20', borderRadius: 14, padding: '20px 22px', marginBottom: 16 },
    label: { fontSize: 10, letterSpacing: 2, color: '#4A6450', textTransform: 'uppercase' as const, fontFamily: 'monospace', marginBottom: 8, display: 'block' },
    h1: { fontFamily: "'Space Grotesk', sans-serif", fontSize: 22, fontWeight: 700, marginBottom: 4 },
    select: { width: '100%', backgroundColor: '#0A1510', border: '1px solid #25432A', borderRadius: 10, color: '#E8F0EA', padding: '10px 14px', fontFamily: 'inherit', fontSize: 13, appearance: 'none' as const, outline: 'none', cursor: 'pointer' },
    btn: { padding: '12px 20px', borderRadius: 10, fontFamily: "'Space Grotesk', sans-serif", fontSize: 14, fontWeight: 700, cursor: 'pointer', border: 'none', transition: 'all 0.15s' },
    btnPrimary: { backgroundColor: '#2ECC71', color: '#000' },
    btnGhost: { backgroundColor: 'transparent', color: '#8AA892', border: '1px solid #1A2E20' },
    statRow: { display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 12, marginBottom: 16 },
    statCard: { backgroundColor: '#0E1C14', border: '1px solid #1A2E20', borderRadius: 12, padding: '14px 16px' },
    statVal: { fontFamily: "'Space Grotesk', sans-serif", fontSize: 26, fontWeight: 700, lineHeight: 1 },
    statLbl: { fontSize: 10, letterSpacing: 1.5, color: '#4A6450', textTransform: 'uppercase' as const, fontFamily: 'monospace', marginTop: 4 },
    tabRow: { display: 'flex', borderBottom: '1px solid #1A2E20', marginBottom: 0 },
    tab: { padding: '11px 16px', fontSize: 12, fontWeight: 600, cursor: 'pointer', border: 'none', backgroundColor: 'transparent', borderBottom: '2px solid transparent', color: '#4A6450', fontFamily: 'inherit', transition: 'all 0.15s' },
    tabActive: { color: '#2ECC71', borderBottomColor: '#2ECC71' },
    outputBody: { padding: '20px', minHeight: 220, lineHeight: 1.75, color: '#8AA892', fontSize: 13, whiteSpace: 'pre-wrap' as const },
    outputActions: { padding: '14px 20px', borderTop: '1px solid #1A2E20', display: 'flex', gap: 8 },
    briefItem: { display: 'flex', alignItems: 'flex-start', gap: 10, padding: '10px 0', borderBottom: '1px solid #1A2E20' },
    errorBox: { backgroundColor: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.3)', borderRadius: 8, padding: '10px 14px', color: '#EF4444', fontSize: 13, marginBottom: 12 },
    navBtn: { padding: '8px 14px', backgroundColor: 'transparent', border: '1px solid #1A2E20', borderRadius: 8, color: '#8AA892', cursor: 'pointer', fontSize: 12, fontFamily: 'inherit' },
  };

  return (
    <div style={styles.page}>
      {/* TOPBAR */}
      <header style={styles.topbar}>
        <div style={styles.topLeft}>
          <div>
            <div style={styles.logoMark}>Flipseer</div>
            <div style={styles.logoSub}>Creator Studio</div>
          </div>
          <span style={{ fontSize: 10, fontWeight: 600, letterSpacing: 1.5, padding: '3px 10px', borderRadius: 20, textTransform: 'uppercase', fontFamily: 'monospace', background: 'rgba(139,92,246,0.15)', color: '#8B5CF6', border: '1px solid rgba(139,92,246,0.3)' }}>
            Beta
          </span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div style={styles.creditsChip}>
            <span style={{ color: creditsLeft > 2 ? '#2ECC71' : '#F59E0B', fontWeight: 600 }}>{creditsLeft}</span>
            <span style={{ color: '#4A6450' }}>/ {creditsTotal} credits</span>
          </div>
          {screen !== 'generate' && (
            <button style={{ ...styles.btn, ...styles.btnPrimary, padding: '8px 16px', fontSize: 13 }} onClick={() => setScreen('generate')}>
              + New Brief
            </button>
          )}
        </div>
      </header>

      <div style={styles.content}>

        {/* ── DASHBOARD ── */}
        {screen === 'dashboard' && (
          <>
            <div style={{ marginBottom: 24 }}>
              <div style={{ fontSize: 11, letterSpacing: 2, color: '#4A6450', textTransform: 'uppercase', fontFamily: 'monospace', marginBottom: 6 }}>
                Creator Workspace
              </div>
              <h1 style={styles.h1}>
                Good {new Date().getHours() < 12 ? 'morning' : new Date().getHours() < 17 ? 'afternoon' : 'evening'},{' '}
                <span style={{ color: '#2ECC71' }}>@{profile?.username || 'creator'}</span>
              </h1>
              <p style={{ color: '#4A6450', fontSize: 13 }}>Your football reputation workspace.</p>
            </div>

            <div style={styles.statRow}>
              <div style={{ ...styles.statCard, borderTop: '2px solid #2ECC71' }}>
                <div style={{ ...styles.statVal, color: '#2ECC71' }}>{creditsLeft}</div>
                <div style={styles.statLbl}>Credits Left</div>
              </div>
              <div style={{ ...styles.statCard, borderTop: '2px solid #8B5CF6' }}>
                <div style={{ ...styles.statVal, color: '#8B5CF6' }}>{recentBriefs.length}</div>
                <div style={styles.statLbl}>Briefs This Month</div>
              </div>
              <div style={{ ...styles.statCard, borderTop: '2px solid #F59E0B' }}>
                <div style={{ ...styles.statVal, color: '#F59E0B' }}>{profile?.prediction_count || 0}</div>
                <div style={styles.statLbl}>Total Predictions</div>
              </div>
            </div>

            {/* Generate CTA */}
            <div style={{ ...styles.card, background: 'linear-gradient(135deg, #0E1C14 0%, #0A150F 100%)', borderColor: '#25432A' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 14 }}>
                <span style={{ fontSize: 20 }}>⚡</span>
                <div>
                  <div style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: 15, fontWeight: 700 }}>Generate Matchday Brief</div>
                  <div style={{ fontSize: 12, color: '#4A6450', marginTop: 2 }}>AI research + social hooks + newsletter in one click</div>
                </div>
              </div>
              <button
                style={{ ...styles.btn, ...styles.btnPrimary, width: '100%', fontSize: 15 }}
                onClick={() => setScreen('generate')}
              >
                Start New Brief →
              </button>
            </div>

            {/* Recent briefs */}
            {recentBriefs.length > 0 && (
              <div style={styles.card}>
                <div style={styles.label}>Recent Briefs</div>
                {recentBriefs.map((b, i) => (
                  <div key={b.id} style={{ ...styles.briefItem, borderBottom: i === recentBriefs.length - 1 ? 'none' : '1px solid #1A2E20' }}>
                    <div style={{ width: 8, height: 8, borderRadius: '50%', background: compColor(b.competition), marginTop: 5, flexShrink: 0 }} />
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontSize: 13, fontWeight: 600 }}>{b.match_label}</div>
                      <div style={{ fontSize: 11, color: '#4A6450', marginTop: 2 }}>{b.competition} · {new Date(b.created_at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}</div>
                    </div>
                    <div style={{ fontSize: 10, fontFamily: 'monospace', fontWeight: 600, padding: '2px 8px', borderRadius: 6, background: 'rgba(46,204,113,0.1)', color: '#2ECC71' }}>
                      1 credit
                    </div>
                  </div>
                ))}
              </div>
            )}

            {recentBriefs.length === 0 && (
              <div style={{ ...styles.card, textAlign: 'center', padding: '32px 20px', color: '#4A6450' }}>
                <div style={{ fontSize: 32, marginBottom: 10 }}>📄</div>
                <div style={{ fontSize: 14, marginBottom: 6 }}>No briefs yet this month</div>
                <div style={{ fontSize: 12 }}>Generate your first matchday brief above.</div>
              </div>
            )}
          </>
        )}

        {/* ── GENERATE ── */}
        {screen === 'generate' && (
          <>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 24 }}>
              <button style={styles.navBtn} onClick={() => { setScreen('dashboard'); setError(''); }}>← Back</button>
              <div>
                <div style={{ fontSize: 11, letterSpacing: 2, color: '#4A6450', textTransform: 'uppercase', fontFamily: 'monospace', marginBottom: 2 }}>New Brief</div>
                <div style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: 18, fontWeight: 700 }}>Select a Match</div>
              </div>
            </div>

            {error && <div style={styles.errorBox}>{error}</div>}

            {creditsLeft <= 0 && (
              <div style={{ backgroundColor: 'rgba(245,158,11,0.1)', border: '1px solid rgba(245,158,11,0.3)', borderRadius: 8, padding: '10px 14px', color: '#F59E0B', fontSize: 13, marginBottom: 12 }}>
                ⚠️ No credits left this month. Resets on the 1st.
              </div>
            )}

            <div style={styles.card}>
              <label style={styles.label}>Choose Match</label>
              <select
                style={styles.select}
                value={selectedMatchId}
                onChange={e => setSelectedMatchId(e.target.value)}
                disabled={loading}
              >
                {Object.entries(grouped).map(([comp, compMatches]) => (
                  <optgroup key={comp} label={comp}>
                    {compMatches.map(m => (
                      <option key={m.id} value={m.id}>
                        {m.home_team} vs {m.away_team}
                        {m.kickoff ? ' — ' + new Date(m.kickoff).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }) : ''}
                      </option>
                    ))}
                  </optgroup>
                ))}
              </select>
            </div>

            {selectedMatch && (
              <div style={{ ...styles.card, background: '#0A150F', borderColor: '#25432A', textAlign: 'center', padding: '24px 20px' }}>
                <div style={{ fontSize: 11, letterSpacing: 2, color: compColor(selectedMatch.competition), textTransform: 'uppercase', fontFamily: 'monospace', marginBottom: 10 }}>
                  {selectedMatch.competition}
                </div>
                <div style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: 20, fontWeight: 700 }}>
                  {selectedMatch.home_team} <span style={{ color: '#4A6450', fontSize: 14 }}>vs</span> {selectedMatch.away_team}
                </div>
                {selectedMatch.kickoff && (
                  <div style={{ fontSize: 12, color: '#4A6450', marginTop: 6, fontFamily: 'monospace' }}>
                    {new Date(selectedMatch.kickoff).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })}
                  </div>
                )}
              </div>
            )}

            <div style={styles.card}>
              <div style={{ fontSize: 12, color: '#4A6450', marginBottom: 14 }}>
                Each brief uses <strong style={{ color: '#2ECC71' }}>1 credit</strong> and generates: Social Hook · Newsletter · Research Brief
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
                <span style={{ fontSize: 12, color: '#8AA892' }}>Credits remaining after this generation</span>
                <span style={{ fontFamily: 'monospace', fontSize: 13, color: creditsLeft > 1 ? '#2ECC71' : '#F59E0B', fontWeight: 600 }}>
                  {creditsLeft - 1} / {creditsTotal}
                </span>
              </div>
              <button
                style={{
                  ...styles.btn,
                  ...styles.btnPrimary,
                  width: '100%',
                  fontSize: 15,
                  opacity: loading || creditsLeft <= 0 ? 0.6 : 1,
                  cursor: loading || creditsLeft <= 0 ? 'not-allowed' : 'pointer',
                }}
                onClick={generate}
                disabled={loading || creditsLeft <= 0}
              >
                {loading ? 'Generating brief… (~10s)' : 'Generate Matchday Brief →'}
              </button>
            </div>
          </>
        )}

        {/* ── RESULT ── */}
        {screen === 'result' && result && (
          <>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 24 }}>
              <button style={styles.navBtn} onClick={() => setScreen('dashboard')}>← Dashboard</button>
              <div>
                <div style={{ fontSize: 11, letterSpacing: 2, color: '#2ECC71', textTransform: 'uppercase', fontFamily: 'monospace', marginBottom: 2 }}>Brief Ready</div>
                <div style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: 18, fontWeight: 700 }}>
                  {selectedMatch?.home_team} vs {selectedMatch?.away_team}
                </div>
              </div>
            </div>

            <div style={{ ...styles.card, padding: 0, overflow: 'hidden' }}>
              <div style={styles.tabRow}>
                {(['social', 'newsletter', 'brief'] as const).map(tab => (
                  <button
                    key={tab}
                    style={{ ...styles.tab, ...(activeTab === tab ? styles.tabActive : {}) }}
                    onClick={() => setActiveTab(tab)}
                  >
                    {tabLabel[tab]}
                  </button>
                ))}
              </div>
              <div style={styles.outputBody}>{result[activeTab]}</div>
              <div style={styles.outputActions}>
                <button style={{ ...styles.btn, ...styles.btnPrimary, padding: '8px 16px', fontSize: 12 }} onClick={copyContent}>
                  {copied ? 'Copied!' : 'Copy →'}
                </button>
                <button style={{ ...styles.btn, ...styles.btnGhost, padding: '8px 14px', fontSize: 12 }} onClick={() => setScreen('generate')}>
                  New Brief
                </button>
              </div>
            </div>

            <div style={{ ...styles.card, marginTop: 0 }}>
              <div style={{ fontSize: 12, color: '#4A6450', marginBottom: 10 }}>
                🔒 Lock your prediction for this match before kickoff to build your track record.
              </div>
              {selectedMatch?.slug && (
                <a
                  href={`/matches/${selectedMatch.slug}`}
                  style={{ display: 'inline-block', padding: '9px 18px', backgroundColor: '#0A1510', border: '1px solid #25432A', borderRadius: 8, color: '#2ECC71', fontSize: 13, fontWeight: 600, textDecoration: 'none' }}
                >
                  View Match & Lock Prediction →
                </a>
              )}
            </div>
          </>
        )}

      </div>
    </div>
  );
}
