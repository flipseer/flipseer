'use client';

import { useState, useEffect, useMemo } from 'react';
import { createClient } from '@/lib/supabase-browser';

const supabase = createClient();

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

type Screen = 'dashboard' | 'generate' | 'result' | 'view';

export default function StudioClient() {
  const [user, setUser] = useState<any>(null);
  const [profile, setProfile] = useState<any>(null);
  const [matches, setMatches] = useState<Match[]>([]);
  const [recentBriefs, setRecentBriefs] = useState<Brief[]>([]);
  const [creditsUsed, setCreditsUsed] = useState(0);
  const creditsTotal = 10;
  const [loading, setLoading] = useState(true);

  const [screen, setScreen] = useState<Screen>('dashboard');
  const [selectedMatchId, setSelectedMatchId] = useState('');
  const [generating, setGenerating] = useState(false);
  const [result, setResult] = useState<{ social: string; newsletter: string; brief: string } | null>(null);
  const [activeTab, setActiveTab] = useState<'social' | 'newsletter' | 'brief'>('social');
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState('');
  const [creatorRecord, setCreatorRecord] = useState<{ correct: number; total: number; competition: string } | null>(null);

  // View brief state
  const [viewBrief, setViewBrief] = useState<{ id: string; match_label: string; competition: string; social: string; newsletter: string; brief: string } | null>(null);
  const [viewLoading, setViewLoading] = useState(false);
  const [viewTab, setViewTab] = useState<'social' | 'newsletter' | 'brief'>('social');
  const [viewCopied, setViewCopied] = useState(false);

  useEffect(() => {
    const init = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        window.location.href = '/auth?next=/studio';
        return;
      }
      setUser(session.user);

      const startOfMonth = new Date();
      startOfMonth.setDate(1);
      startOfMonth.setHours(0, 0, 0, 0);

      const [profileRes, matchRes, briefRes] = await Promise.all([
        supabase.from('profiles').select('username, total_points, country, prediction_count').eq('id', session.user.id).single(),
        supabase.from('matches').select('id, home_team, away_team, competition, kickoff, slug').in('status', ['upcoming', 'live']).not('slug', 'is', null).order('kickoff', { ascending: true }).limit(40),
        supabase.from('studio_briefs').select('id, match_label, competition, created_at, credits_used').eq('user_id', session.user.id).gte('created_at', startOfMonth.toISOString()).order('created_at', { ascending: false }),
      ]);

      setProfile(profileRes.data);
      setMatches(matchRes.data || []);
      const briefs = briefRes.data || [];
      setRecentBriefs(briefs);
      setCreditsUsed(briefs.reduce((sum: number, b: any) => sum + (b.credits_used || 1), 0));

      // Fetch creator's prediction record for reputation proof
      const { data: preds } = await supabase
        .from('predictions')
        .select('result, match_id, matches!inner(competition)')
        .eq('user_id', session.user.id)
        .not('result', 'is', null)
        .limit(100);
      if (preds && preds.length >= 5) {
        const correct = preds.filter((p: any) => p.result === 'correct').length;
        const compCounts: Record<string, number> = {};
        preds.forEach((p: any) => {
          const c = (p.matches as any)?.competition?.replace(' 2026/27', '') || 'Overall';
          compCounts[c] = (compCounts[c] || 0) + 1;
        });
        const topComp = Object.entries(compCounts).sort((a, b) => b[1] - a[1])[0]?.[0] || 'Overall';
        setCreatorRecord({ correct, total: preds.length, competition: topComp });
      }

      setLoading(false);
    };
    init();
  }, []);

  const selectedMatch = useMemo(() => matches.find(m => String(m.id) === String(selectedMatchId)), [matches, selectedMatchId]);

  const grouped = useMemo(() => {
    const g: Record<string, Match[]> = {};
    matches.forEach(m => {
      const comp = m.competition?.replace(' 2026/27', '') || 'Other';
      if (!g[comp]) g[comp] = [];
      g[comp].push(m);
    });
    return g;
  }, [matches]);

  const handleOpenBrief = async (brief: Brief) => {
    setViewLoading(true);
    setViewTab('social');
    setViewBrief(null);
    setScreen('view');

    const { data, error } = await supabase
      .from('studio_briefs')
      .select('id, match_label, competition, social_hooks, newsletter, brief')
      .eq('id', brief.id)
      .single();

    if (error || !data) {
      setViewBrief({ id: brief.id, match_label: brief.match_label, competition: brief.competition, social: '', newsletter: '', brief: 'Unable to load brief content.' });
    } else {
      setViewBrief({
        id: data.id,
        match_label: data.match_label,
        competition: data.competition?.replace(' 2026/27', '') || data.competition,
        social: data.social_hooks || '',
        newsletter: data.newsletter || '',
        brief: data.brief || '',
      });
    }
    setViewLoading(false);
  };

  const handleGenerate = async () => {
    if (!selectedMatch) return;
    setGenerating(true);
    setError('');
    try {
      const { data: { session } } = await supabase.auth.getSession();
      const res = await fetch('/api/studio/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + session?.access_token },
        body: JSON.stringify({
          matchId: selectedMatch.id,
          homeTeam: selectedMatch.home_team,
          awayTeam: selectedMatch.away_team,
          competition: selectedMatch.competition?.replace(' 2026/27', '') || selectedMatch.competition,
          kickoff: selectedMatch.kickoff,
        }),
      });
      const data = await res.json();
      if (!res.ok) { setError(data.error || 'Generation failed'); setGenerating(false); return; }
      setResult({ social: data.social, newsletter: data.newsletter, brief: data.brief });
      setCreditsUsed(data.creditsUsed);
      setScreen('result');
    } catch {
      setError('Something went wrong. Try again.');
    }
    setGenerating(false);
  };

  const handleCopy = async (text: string) => {
    try { await navigator.clipboard.writeText(text); } catch { /* ignore */ }
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleViewCopy = async (text: string) => {
    try { await navigator.clipboard.writeText(text); } catch { /* ignore */ }
    setViewCopied(true);
    setTimeout(() => setViewCopied(false), 2000);
  };

  const creditsLeft = creditsTotal - creditsUsed;
  const creditPct = (creditsLeft / creditsTotal) * 100;
  const creditColor = creditsLeft > 6 ? '#00FF87' : creditsLeft > 3 ? '#F59E0B' : '#EF4444';

  if (loading) {
    return (
      <main style={{ backgroundColor: '#060D07', minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: "'Inter', 'Arial', sans-serif" }}>
        <div style={{ textAlign: 'center' }}>
          <div style={{ fontSize: '28px', marginBottom: '12px', letterSpacing: '-1px', color: '#00FF87', fontWeight: 800 }}>⚡</div>
          <div style={{ fontSize: '12px', color: '#3D5540', letterSpacing: '3px', textTransform: 'uppercase' }}>Initialising Studio</div>
        </div>
      </main>
    );
  }

  // ── DASHBOARD ──
  if (screen === 'dashboard') {
    return (
      <main style={{ backgroundColor: '#060D07', minHeight: '100vh', fontFamily: "'Inter', 'Arial', sans-serif", color: 'white' }}>
        <style>{`
          @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&family=JetBrains+Mono:wght@400;600&display=swap');
          .studio-row:hover { background: rgba(0,255,135,0.04) !important; border-color: rgba(0,255,135,0.2) !important; }
          .gen-btn:hover:not(:disabled) { background: #00E87A !important; transform: translateY(-1px); box-shadow: 0 8px 32px rgba(0,255,135,0.3) !important; }
          .gen-btn:disabled { opacity: 0.35; cursor: not-allowed; }
          .tab-btn:hover { color: #00FF87 !important; }
        `}</style>

        {/* Top bar */}
        <div style={{ borderBottom: '1px solid #0F2416', backgroundColor: '#070F08', padding: '0 24px' }}>
          <div style={{ maxWidth: '900px', margin: '0 auto', display: 'flex', alignItems: 'center', justifyContent: 'space-between', height: '52px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <span style={{ fontSize: '16px', fontWeight: 800, letterSpacing: '-0.5px', color: '#00FF87' }}>⚡ CREATOR STUDIO</span>
              <span style={{ fontSize: '10px', color: '#1A5C2E', backgroundColor: '#0A2914', border: '1px solid #1A5C2E', padding: '2px 8px', borderRadius: '4px', letterSpacing: '1px', fontWeight: 600 }}>BETA</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <div style={{ width: '6px', height: '6px', borderRadius: '50%', backgroundColor: creditColor, boxShadow: `0 0 6px ${creditColor}` }} />
                <span style={{ fontSize: '11px', color: '#3D5540', fontFamily: 'JetBrains Mono, monospace' }}>{creditsLeft}/{creditsTotal} credits</span>
              </div>
              {profile?.username && (
                <a href={'/u/' + profile.username} style={{ fontSize: '11px', color: '#1A5C2E', textDecoration: 'none', letterSpacing: '0.5px' }}>@{profile.username}</a>
              )}
            </div>
          </div>
        </div>

        <div style={{ maxWidth: '900px', margin: '0 auto', padding: '32px 24px' }}>

          {/* Stats row */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '1px', backgroundColor: '#0F2416', border: '1px solid #0F2416', borderRadius: '8px', overflow: 'hidden', marginBottom: '24px' }}>
            {[
              { label: 'Credits Left', value: creditsLeft, unit: `/${creditsTotal}`, color: creditColor },
              { label: 'Briefs This Month', value: recentBriefs.length, unit: '', color: '#fff' },
              { label: 'Total Points', value: profile?.total_points || 0, unit: ' pts', color: '#fff' },
              { label: 'Predictions', value: profile?.prediction_count || 0, unit: '', color: '#fff' },
            ].map(({ label, value, unit, color }) => (
              <div key={label} style={{ backgroundColor: '#080F09', padding: '20px 24px' }}>
                <div style={{ fontSize: '10px', color: '#2A4A30', letterSpacing: '2px', textTransform: 'uppercase', marginBottom: '8px', fontWeight: 600 }}>{label}</div>
                <div style={{ fontSize: '28px', fontWeight: 800, color, letterSpacing: '-1px', fontFamily: 'JetBrains Mono, monospace', lineHeight: 1 }}>
                  {value}<span style={{ fontSize: '14px', color: '#2A4A30', fontWeight: 400 }}>{unit}</span>
                </div>
              </div>
            ))}
          </div>

          {/* Credit bar */}
          <div style={{ marginBottom: '32px' }}>
            <div style={{ height: '2px', backgroundColor: '#0F2416', borderRadius: '1px', overflow: 'hidden' }}>
              <div style={{ height: '100%', width: creditPct + '%', backgroundColor: creditColor, borderRadius: '1px', transition: 'width 0.5s ease', boxShadow: `0 0 8px ${creditColor}60` }} />
            </div>
            <div style={{ marginTop: '6px', fontSize: '10px', color: '#2A4A30', letterSpacing: '1px' }}>MONTHLY ALLOWANCE · RESETS 1ST OF MONTH</div>
          </div>

          {/* Main CTA */}
          <div style={{ backgroundColor: '#080F09', border: '1px solid #0F2416', borderRadius: '8px', padding: '32px', marginBottom: '24px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '24px' }}>
            <div>
              <div style={{ fontSize: '18px', fontWeight: 700, letterSpacing: '-0.5px', marginBottom: '6px' }}>Generate Match Brief</div>
              <div style={{ fontSize: '13px', color: '#3D5540', lineHeight: 1.6 }}>AI-written social hooks, newsletter copy &amp; research brief.<br />Pick a match · 1 credit · ~10 seconds.</div>
            </div>
            {creditsLeft > 0 ? (
              <button
                className="gen-btn"
                onClick={() => setScreen('generate')}
                style={{ backgroundColor: '#00FF87', color: '#060D07', border: 'none', borderRadius: '6px', padding: '14px 28px', fontSize: '13px', fontWeight: 700, cursor: 'pointer', whiteSpace: 'nowrap', letterSpacing: '0.3px', transition: 'all 0.15s ease', flexShrink: 0 }}
              >
                ⚡ New Brief
              </button>
            ) : (
              <div style={{ fontSize: '12px', color: '#EF4444', border: '1px solid rgba(239,68,68,0.3)', padding: '10px 16px', borderRadius: '6px', whiteSpace: 'nowrap' }}>Credits exhausted</div>
            )}
          </div>

          {/* Recent briefs */}
          {recentBriefs.length > 0 && (
            <div>
              <div style={{ fontSize: '10px', color: '#2A4A30', letterSpacing: '2px', textTransform: 'uppercase', marginBottom: '12px', fontWeight: 600 }}>Recent Briefs</div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1px', backgroundColor: '#0F2416', border: '1px solid #0F2416', borderRadius: '8px', overflow: 'hidden' }}>
                {recentBriefs.map((b, i) => (
                  <div
                    key={b.id}
                    className="studio-row"
                    onClick={() => handleOpenBrief(b)}
                    style={{ backgroundColor: '#080F09', padding: '14px 20px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', border: '1px solid transparent', transition: 'all 0.15s ease', cursor: 'pointer' }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                      <span style={{ fontSize: '10px', color: '#1A5C2E', fontFamily: 'JetBrains Mono, monospace', minWidth: '20px' }}>{String(i + 1).padStart(2, '0')}</span>
                      <div>
                        <div style={{ fontSize: '13px', fontWeight: 600 }}>{b.match_label}</div>
                        <div style={{ fontSize: '11px', color: '#2A4A30', marginTop: '2px' }}>{b.competition?.replace(' 2026/27', '')} · {new Date(b.created_at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</div>
                      </div>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                      <span style={{ fontSize: '10px', color: '#2A4A30', letterSpacing: '0.5px' }}>Open →</span>
                      <div style={{ fontSize: '10px', color: '#1A5C2E', fontFamily: 'JetBrains Mono, monospace', border: '1px solid #0F2416', padding: '3px 8px', borderRadius: '4px' }}>−1 credit</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </main>
    );
  }

  // ── GENERATE ──
  if (screen === 'generate') {
    return (
      <main style={{ backgroundColor: '#060D07', minHeight: '100vh', fontFamily: "'Inter', 'Arial', sans-serif", color: 'white' }}>
        <style>{`
          @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&family=JetBrains+Mono:wght@400;600&display=swap');
          .gen-btn:hover:not(:disabled) { background: #00E87A !important; transform: translateY(-1px); box-shadow: 0 8px 32px rgba(0,255,135,0.3) !important; }
          .gen-btn:disabled { opacity: 0.35; cursor: not-allowed; }
          select option { background: #080F09; }
          select:focus { outline: none; border-color: #00FF87 !important; box-shadow: 0 0 0 2px rgba(0,255,135,0.1) !important; }
        `}</style>

        {/* Top bar */}
        <div style={{ borderBottom: '1px solid #0F2416', backgroundColor: '#070F08', padding: '0 24px' }}>
          <div style={{ maxWidth: '900px', margin: '0 auto', display: 'flex', alignItems: 'center', gap: '16px', height: '52px' }}>
            <button onClick={() => setScreen('dashboard')} style={{ background: 'none', border: 'none', color: '#2A4A30', cursor: 'pointer', fontSize: '18px', padding: 0, lineHeight: 1 }}>←</button>
            <span style={{ fontSize: '11px', color: '#2A4A30', letterSpacing: '2px', textTransform: 'uppercase' }}>Generate Brief</span>
          </div>
        </div>

        <div style={{ maxWidth: '640px', margin: '0 auto', padding: '48px 24px' }}>

          {/* Match selector */}
          <div style={{ marginBottom: '32px' }}>
            <div style={{ fontSize: '10px', color: '#2A4A30', letterSpacing: '2px', textTransform: 'uppercase', marginBottom: '10px', fontWeight: 600 }}>Select Match</div>
            <select
              value={selectedMatchId}
              onChange={e => setSelectedMatchId(e.target.value)}
              style={{ width: '100%', backgroundColor: '#080F09', color: 'white', border: '1px solid #0F2416', borderRadius: '6px', padding: '14px 16px', fontSize: '14px', fontFamily: 'Inter, Arial, sans-serif', cursor: 'pointer', transition: 'border-color 0.15s ease', appearance: 'none', backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 12 12'%3E%3Cpath fill='%232A4A30' d='M6 8L1 3h10z'/%3E%3C/svg%3E")`, backgroundRepeat: 'no-repeat', backgroundPosition: 'right 16px center' }}
            >
              <option value="">— Select a match —</option>
              {Object.entries(grouped).map(([comp, ms]) => (
                <optgroup key={comp} label={comp}>
                  {ms.map(m => (
                    <option key={m.id} value={m.id}>
                      {m.home_team} vs {m.away_team}{m.kickoff ? ' · ' + new Date(m.kickoff).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }) : ''}
                    </option>
                  ))}
                </optgroup>
              ))}
            </select>
          </div>

          {/* Match preview */}
          {selectedMatch ? (
            <div style={{ backgroundColor: '#080F09', border: '1px solid #0F2416', borderRadius: '8px', padding: '24px', marginBottom: '32px', textAlign: 'center' }}>
              <div style={{ fontSize: '11px', color: '#2A4A30', letterSpacing: '2px', textTransform: 'uppercase', marginBottom: '12px' }}>{selectedMatch.competition?.replace(' 2026/27', '')}</div>
              <div style={{ fontSize: '22px', fontWeight: 700, letterSpacing: '-0.5px', marginBottom: '8px' }}>
                {selectedMatch.home_team} <span style={{ color: '#1A5C2E', fontSize: '16px', fontWeight: 400 }}>vs</span> {selectedMatch.away_team}
              </div>
              {selectedMatch.kickoff && (
                <div style={{ fontSize: '12px', color: '#2A4A30', fontFamily: 'JetBrains Mono, monospace' }}>
                  {new Date(selectedMatch.kickoff).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })}
                </div>
              )}
            </div>
          ) : (
            <div style={{ backgroundColor: '#080F09', border: '1px dashed #0F2416', borderRadius: '8px', padding: '32px', marginBottom: '32px', textAlign: 'center', color: '#1A5C2E', fontSize: '13px' }}>
              No match selected
            </div>
          )}

          {/* What you get */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '1px', backgroundColor: '#0F2416', borderRadius: '6px', overflow: 'hidden', marginBottom: '32px' }}>
            {[
              { icon: '📱', label: 'Social Hook', desc: 'Twitter/X thread starter' },
              { icon: '📧', label: 'Newsletter', desc: '150-word blurb' },
              { icon: '📋', label: 'Research Brief', desc: 'H2H · form · verdict' },
            ].map(({ icon, label, desc }) => (
              <div key={label} style={{ backgroundColor: '#080F09', padding: '16px', textAlign: 'center' }}>
                <div style={{ fontSize: '18px', marginBottom: '6px' }}>{icon}</div>
                <div style={{ fontSize: '11px', fontWeight: 600, marginBottom: '3px' }}>{label}</div>
                <div style={{ fontSize: '10px', color: '#2A4A30' }}>{desc}</div>
              </div>
            ))}
          </div>

          {error && (
            <div style={{ backgroundColor: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.2)', borderRadius: '6px', padding: '12px 16px', marginBottom: '16px', fontSize: '13px', color: '#EF4444' }}>
              {error}
            </div>
          )}

          <button
            className="gen-btn"
            onClick={handleGenerate}
            disabled={!selectedMatchId || generating}
            style={{ width: '100%', backgroundColor: '#00FF87', color: '#060D07', border: 'none', borderRadius: '6px', padding: '16px', fontSize: '14px', fontWeight: 700, cursor: 'pointer', letterSpacing: '0.3px', transition: 'all 0.15s ease', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}
          >
            {generating ? (
              <>
                <span style={{ display: 'inline-block', width: '14px', height: '14px', border: '2px solid rgba(6,13,7,0.3)', borderTopColor: '#060D07', borderRadius: '50%', animation: 'spin 0.7s linear infinite' }} />
                Generating…
              </>
            ) : (
              <>⚡ Generate Brief — 1 credit</>
            )}
          </button>
          <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>

          <div style={{ marginTop: '12px', textAlign: 'center', fontSize: '11px', color: '#1A5C2E' }}>{creditsLeft} of {creditsTotal} credits remaining this month</div>
        </div>
      </main>
    );
  }

  // ── VIEW BRIEF (open from dashboard) ──
  if (screen === 'view') {
    const tabs = [
      { key: 'social' as const, icon: '📱', label: 'Social' },
      { key: 'newsletter' as const, icon: '📧', label: 'Newsletter' },
      { key: 'brief' as const, icon: '📋', label: 'Brief' },
    ];
    const viewTabContent = viewBrief ? viewBrief[viewTab] : '';

    return (
      <main style={{ backgroundColor: '#060D07', minHeight: '100vh', fontFamily: "'Inter', 'Arial', sans-serif", color: 'white' }}>
        <style>{`
          @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&family=JetBrains+Mono:wght@400;600&display=swap');
          .tab-pill:hover { border-color: #00FF87 !important; color: #00FF87 !important; }
          .copy-btn:hover { background: #00E87A !important; }
          .action-btn:hover { border-color: #00FF87 !important; color: #00FF87 !important; }
        `}</style>

        {/* Top bar */}
        <div style={{ borderBottom: '1px solid #0F2416', backgroundColor: '#070F08', padding: '0 24px' }}>
          <div style={{ maxWidth: '900px', margin: '0 auto', display: 'flex', alignItems: 'center', justifyContent: 'space-between', height: '52px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
              <button onClick={() => setScreen('dashboard')} style={{ background: 'none', border: 'none', color: '#2A4A30', cursor: 'pointer', fontSize: '18px', padding: 0, lineHeight: 1 }}>←</button>
              <div>
                <span style={{ fontSize: '11px', color: '#00FF87', letterSpacing: '1px', textTransform: 'uppercase', fontWeight: 600 }}>📋 Brief</span>
                {viewBrief && <span style={{ fontSize: '11px', color: '#2A4A30', marginLeft: '12px' }}>{viewBrief.match_label}</span>}
              </div>
            </div>
            <div style={{ fontSize: '10px', color: '#1A5C2E', fontFamily: 'JetBrains Mono, monospace' }}>{creditsLeft}/{creditsTotal} credits left</div>
          </div>
        </div>

        <div style={{ maxWidth: '760px', margin: '0 auto', padding: '32px 24px' }}>

          {viewLoading ? (
            <div style={{ textAlign: 'center', paddingTop: '80px' }}>
              <div style={{ display: 'inline-block', width: '20px', height: '20px', border: '2px solid #0F2416', borderTopColor: '#00FF87', borderRadius: '50%', animation: 'spin 0.7s linear infinite' }} />
              <div style={{ marginTop: '12px', fontSize: '12px', color: '#2A4A30', letterSpacing: '2px' }}>LOADING BRIEF…</div>
              <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
            </div>
          ) : viewBrief ? (
            <>
              {/* Match label */}
              <div style={{ backgroundColor: '#080F09', border: '1px solid #0F2416', borderRadius: '6px', padding: '12px 16px', marginBottom: '20px' }}>
                <div style={{ fontSize: '10px', color: '#2A4A30', letterSpacing: '2px', textTransform: 'uppercase', marginBottom: '4px' }}>{viewBrief.competition}</div>
                <div style={{ fontSize: '15px', fontWeight: 700 }}>{viewBrief.match_label}</div>
              </div>

              {/* Tab pills */}
              <div style={{ display: 'flex', gap: '8px', marginBottom: '24px' }}>
                {tabs.map(({ key, icon, label }) => (
                  <button
                    key={key}
                    className="tab-pill"
                    onClick={() => setViewTab(key)}
                    style={{ background: 'none', border: `1px solid ${viewTab === key ? '#00FF87' : '#0F2416'}`, borderRadius: '6px', padding: '8px 16px', color: viewTab === key ? '#00FF87' : '#2A4A30', cursor: 'pointer', fontSize: '12px', fontWeight: viewTab === key ? 700 : 400, transition: 'all 0.15s ease', fontFamily: 'Inter, Arial, sans-serif', display: 'flex', alignItems: 'center', gap: '6px' }}
                  >
                    {icon} {label}
                  </button>
                ))}
              </div>

              {/* Content */}
              <div style={{ backgroundColor: '#080F09', border: '1px solid #0F2416', borderRadius: '8px', marginBottom: '16px', overflow: 'hidden' }}>
                <div style={{ borderBottom: '1px solid #0F2416', padding: '12px 20px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <span style={{ fontSize: '10px', color: '#2A4A30', letterSpacing: '2px', textTransform: 'uppercase', fontWeight: 600 }}>
                    {tabs.find(t => t.key === viewTab)?.icon} {tabs.find(t => t.key === viewTab)?.label}
                  </span>
                  <span style={{ fontSize: '10px', color: '#1A5C2E', fontFamily: 'JetBrains Mono, monospace' }}>{viewTabContent.length} chars</span>
                </div>
                <div style={{ padding: '24px', fontSize: viewTab === 'brief' ? '13px' : '14px', lineHeight: '1.8', whiteSpace: 'pre-wrap', color: '#C8D9CB', fontFamily: viewTab === 'brief' ? 'JetBrains Mono, monospace' : 'Inter, Arial, sans-serif' }}>
                  {viewTabContent || <span style={{ color: '#1A5C2E', fontStyle: 'italic' }}>No content</span>}
                </div>
              </div>

              {/* Actions */}
              <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                <button
                  className="copy-btn"
                  onClick={() => handleViewCopy(viewTabContent)}
                  style={{ backgroundColor: '#00FF87', color: '#060D07', border: 'none', borderRadius: '6px', padding: '12px 24px', fontSize: '13px', fontWeight: 700, cursor: 'pointer', transition: 'all 0.15s ease', display: 'flex', alignItems: 'center', gap: '6px' }}
                >
                  {viewCopied ? '✓ Copied' : 'Copy'}
                </button>
                {creditsLeft > 0 && (
                  <button
                    className="action-btn"
                    onClick={() => setScreen('generate')}
                    style={{ background: 'none', border: '1px solid #0F2416', borderRadius: '6px', padding: '12px 20px', fontSize: '13px', color: '#3D5540', cursor: 'pointer', transition: 'all 0.15s ease', fontFamily: 'Inter, Arial, sans-serif' }}
                  >
                    Generate Another — 1 credit
                  </button>
                )}
              </div>
            </>
          ) : null}
        </div>
      </main>
    );
  }

  // ── RESULT (after fresh generation) ──
  if (screen === 'result' && result) {
    const tabs = [
      { key: 'social' as const, icon: '📱', label: 'Social' },
      { key: 'newsletter' as const, icon: '📧', label: 'Newsletter' },
      { key: 'brief' as const, icon: '📋', label: 'Brief' },
    ];
    const tabContent = result[activeTab];

    return (
      <main style={{ backgroundColor: '#060D07', minHeight: '100vh', fontFamily: "'Inter', 'Arial', sans-serif", color: 'white' }}>
        <style>{`
          @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&family=JetBrains+Mono:wght@400;600&display=swap');
          .tab-pill:hover { border-color: #00FF87 !important; color: #00FF87 !important; }
          .copy-btn:hover { background: #00E87A !important; }
          .action-btn:hover { border-color: #00FF87 !important; color: #00FF87 !important; }
        `}</style>

        {/* Top bar */}
        <div style={{ borderBottom: '1px solid #0F2416', backgroundColor: '#070F08', padding: '0 24px' }}>
          <div style={{ maxWidth: '900px', margin: '0 auto', display: 'flex', alignItems: 'center', justifyContent: 'space-between', height: '52px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
              <button onClick={() => setScreen('dashboard')} style={{ background: 'none', border: 'none', color: '#2A4A30', cursor: 'pointer', fontSize: '18px', padding: 0, lineHeight: 1 }}>←</button>
              <div>
                <span style={{ fontSize: '11px', color: '#00FF87', letterSpacing: '1px', textTransform: 'uppercase', fontWeight: 600 }}>✓ Brief Ready</span>
                {selectedMatch && <span style={{ fontSize: '11px', color: '#2A4A30', marginLeft: '12px' }}>{selectedMatch.home_team} vs {selectedMatch.away_team}</span>}
              </div>
            </div>
            <div style={{ fontSize: '10px', color: '#1A5C2E', fontFamily: 'JetBrains Mono, monospace' }}>{creditsTotal - creditsUsed}/{creditsTotal} credits left</div>
          </div>
        </div>

        <div style={{ maxWidth: '760px', margin: '0 auto', padding: '32px 24px' }}>

          {/* Creator record strip */}
          {creatorRecord && (
            <div style={{ backgroundColor: '#080F09', border: '1px solid #0F2416', borderRadius: '6px', padding: '10px 16px', marginBottom: '20px', display: 'flex', alignItems: 'center', gap: '12px' }}>
              <span style={{ fontSize: '10px', color: '#2A4A30', letterSpacing: '1px', textTransform: 'uppercase' }}>Your Record</span>
              <span style={{ fontSize: '13px', fontWeight: 700, fontFamily: 'JetBrains Mono, monospace', color: '#00FF87' }}>
                {creatorRecord.correct}/{creatorRecord.total}
              </span>
              <span style={{ fontSize: '11px', color: '#3D5540' }}>
                {Math.round(creatorRecord.correct / creatorRecord.total * 100)}% · {creatorRecord.competition}
              </span>
            </div>
          )}

          {/* Tab pills */}
          <div style={{ display: 'flex', gap: '8px', marginBottom: '24px' }}>
            {tabs.map(({ key, icon, label }) => (
              <button
                key={key}
                className="tab-pill"
                onClick={() => setActiveTab(key)}
                style={{ background: 'none', border: `1px solid ${activeTab === key ? '#00FF87' : '#0F2416'}`, borderRadius: '6px', padding: '8px 16px', color: activeTab === key ? '#00FF87' : '#2A4A30', cursor: 'pointer', fontSize: '12px', fontWeight: activeTab === key ? 700 : 400, transition: 'all 0.15s ease', fontFamily: 'Inter, Arial, sans-serif', display: 'flex', alignItems: 'center', gap: '6px' }}
              >
                {icon} {label}
              </button>
            ))}
          </div>

          {/* Content */}
          <div style={{ backgroundColor: '#080F09', border: '1px solid #0F2416', borderRadius: '8px', marginBottom: '16px', overflow: 'hidden' }}>
            <div style={{ borderBottom: '1px solid #0F2416', padding: '12px 20px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <span style={{ fontSize: '10px', color: '#2A4A30', letterSpacing: '2px', textTransform: 'uppercase', fontWeight: 600 }}>
                {tabs.find(t => t.key === activeTab)?.icon} {tabs.find(t => t.key === activeTab)?.label}
              </span>
              <span style={{ fontSize: '10px', color: '#1A5C2E', fontFamily: 'JetBrains Mono, monospace' }}>{tabContent.length} chars</span>
            </div>
            <div style={{ padding: '24px', fontSize: activeTab === 'brief' ? '13px' : '14px', lineHeight: '1.8', whiteSpace: 'pre-wrap', color: '#C8D9CB', fontFamily: activeTab === 'brief' ? 'JetBrains Mono, monospace' : 'Inter, Arial, sans-serif' }}>
              {tabContent}
            </div>
          </div>

          {/* Actions */}
          <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
            <button
              className="copy-btn"
              onClick={() => handleCopy(tabContent)}
              style={{ backgroundColor: '#00FF87', color: '#060D07', border: 'none', borderRadius: '6px', padding: '12px 24px', fontSize: '13px', fontWeight: 700, cursor: 'pointer', transition: 'all 0.15s ease', display: 'flex', alignItems: 'center', gap: '6px' }}
            >
              {copied ? '✓ Copied' : 'Copy'}
            </button>
            {selectedMatch?.slug && (
              <a
                href={'/matches/' + selectedMatch.slug}
                className="action-btn"
                style={{ border: '1px solid #00FF87', borderRadius: '6px', padding: '12px 20px', fontSize: '13px', color: '#00FF87', cursor: 'pointer', transition: 'all 0.15s ease', textDecoration: 'none', display: 'inline-flex', alignItems: 'center', fontWeight: 600 }}
              >
                Match Page →
              </a>
            )}
            {creditsLeft > 0 && (
              <button
                className="action-btn"
                onClick={() => { setScreen('generate'); setResult(null); }}
                style={{ background: 'none', border: '1px solid #0F2416', borderRadius: '6px', padding: '12px 20px', fontSize: '13px', color: '#3D5540', cursor: 'pointer', transition: 'all 0.15s ease', fontFamily: 'Inter, Arial, sans-serif' }}
              >
                Generate Another — 1 credit
              </button>
            )}
          </div>
        </div>
      </main>
    );
  }

  return null;
}
