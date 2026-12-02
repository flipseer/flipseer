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

type Screen = 'dashboard' | 'generate' | 'result';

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

  const creditsLeft = creditsTotal - creditsUsed;

  // ── Styles ──
  const s = {
    page: { backgroundColor: '#0D1F0F', minHeight: '100vh', fontFamily: 'Arial, sans-serif', color: 'white', padding: '24px 20px 60px' } as React.CSSProperties,
    card: { backgroundColor: '#0D2B14', border: '1px solid #1A7A4A', borderRadius: '12px', padding: '20px', marginBottom: '16px' } as React.CSSProperties,
    btn: { backgroundColor: '#2ECC71', color: '#0D1F0F', border: 'none', borderRadius: '8px', padding: '12px 24px', fontSize: '14px', fontWeight: 'bold', cursor: 'pointer' } as React.CSSProperties,
    btnOutline: { backgroundColor: 'transparent', color: '#2ECC71', border: '1px solid #2ECC71', borderRadius: '8px', padding: '10px 20px', fontSize: '13px', fontWeight: 'bold', cursor: 'pointer' } as React.CSSProperties,
    label: { fontSize: '11px', color: '#6B7280', letterSpacing: '0.08em', textTransform: 'uppercase' as const, marginBottom: '4px' },
    h1: { fontFamily: 'Georgia, serif', fontSize: '24px', marginBottom: '4px' } as React.CSSProperties,
    tab: (active: boolean) => ({ padding: '8px 16px', border: 'none', borderBottom: active ? '2px solid #2ECC71' : '2px solid transparent', backgroundColor: 'transparent', color: active ? '#2ECC71' : '#6B7280', cursor: 'pointer', fontSize: '13px', fontWeight: 'bold' } as React.CSSProperties),
  };

  if (loading) {
    return (
      <main style={s.page}>
        <div style={{ maxWidth: '640px', margin: '0 auto', textAlign: 'center', paddingTop: '80px' }}>
          <div style={{ fontSize: '32px', marginBottom: '16px' }}>⚡</div>
          <p style={{ color: '#6B7280' }}>Loading Creator Studio…</p>
        </div>
      </main>
    );
  }

  // ── Dashboard ──
  if (screen === 'dashboard') {
    return (
      <main style={s.page}>
        <div style={{ maxWidth: '640px', margin: '0 auto' }}>
          <div style={{ marginBottom: '24px' }}>
            <h1 style={s.h1}>⚡ Creator Studio</h1>
            <p style={{ color: '#6B7280', fontSize: '13px' }}>AI-powered match briefs for football creators</p>
          </div>

          {/* Credits */}
          <div style={s.card}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
              <div>
                <div style={s.label}>Monthly Credits</div>
                <div style={{ fontSize: '28px', fontWeight: 'bold', color: creditsLeft > 3 ? '#2ECC71' : '#F59E0B' }}>{creditsLeft}<span style={{ fontSize: '14px', color: '#6B7280' }}>/{creditsTotal}</span></div>
              </div>
              <div style={{ textAlign: 'right' }}>
                <div style={s.label}>Briefs this month</div>
                <div style={{ fontSize: '20px', fontWeight: 'bold' }}>{recentBriefs.length}</div>
              </div>
            </div>
            <div style={{ height: '6px', backgroundColor: '#1A3A1A', borderRadius: '3px', overflow: 'hidden' }}>
              <div style={{ height: '100%', width: (creditsLeft / creditsTotal * 100) + '%', backgroundColor: creditsLeft > 3 ? '#2ECC71' : '#F59E0B', borderRadius: '3px' }} />
            </div>
            <div style={{ marginTop: '8px', fontSize: '11px', color: '#6B7280' }}>Resets on the 1st of each month</div>
          </div>

          {/* Profile */}
          {profile && (
            <div style={{ ...s.card, display: 'flex', gap: '24px' }}>
              <div>
                <div style={s.label}>Total Points</div>
                <div style={{ fontSize: '20px', fontWeight: 'bold', color: '#2ECC71' }}>{profile.total_points || 0}</div>
              </div>
              <div>
                <div style={s.label}>Predictions</div>
                <div style={{ fontSize: '20px', fontWeight: 'bold' }}>{profile.prediction_count || 0}</div>
              </div>
              {profile.username && (
                <div style={{ marginLeft: 'auto' }}>
                  <a href={'/u/' + profile.username} style={{ color: '#2ECC71', fontSize: '13px', textDecoration: 'none' }}>View profile →</a>
                </div>
              )}
            </div>
          )}

          {/* Generate CTA */}
          <div style={{ ...s.card, border: '1px solid #2ECC71', textAlign: 'center' }}>
            <div style={{ fontSize: '32px', marginBottom: '12px' }}>✍️</div>
            <h2 style={{ fontFamily: 'Georgia, serif', fontSize: '18px', marginBottom: '8px' }}>Generate a Match Brief</h2>
            <p style={{ color: '#6B7280', fontSize: '13px', marginBottom: '16px' }}>Pick an upcoming match and get AI-written social hooks, newsletter copy, and a research brief in seconds.</p>
            {creditsLeft > 0 ? (
              <button style={s.btn} onClick={() => setScreen('generate')}>Generate Brief — {creditsLeft} credit{creditsLeft !== 1 ? 's' : ''} left</button>
            ) : (
              <div style={{ color: '#F59E0B', fontSize: '13px' }}>Credits exhausted — resets on the 1st</div>
            )}
          </div>

          {/* Recent briefs */}
          {recentBriefs.length > 0 && (
            <div>
              <div style={{ ...s.label, marginBottom: '12px' }}>Recent Briefs</div>
              {recentBriefs.map(b => (
                <div key={b.id} style={{ ...s.card, padding: '14px 16px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div>
                    <div style={{ fontSize: '14px', fontWeight: 'bold' }}>{b.match_label}</div>
                    <div style={{ fontSize: '11px', color: '#6B7280', marginTop: '2px' }}>{b.competition} · {new Date(b.created_at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}</div>
                  </div>
                  <div style={{ fontSize: '11px', color: '#2ECC71' }}>1 credit</div>
                </div>
              ))}
            </div>
          )}
        </div>
      </main>
    );
  }

  // ── Generate ──
  if (screen === 'generate') {
    return (
      <main style={s.page}>
        <div style={{ maxWidth: '640px', margin: '0 auto' }}>
          <button onClick={() => setScreen('dashboard')} style={{ background: 'none', border: 'none', color: '#6B7280', cursor: 'pointer', fontSize: '13px', marginBottom: '20px', padding: 0 }}>← Back</button>
          <h1 style={s.h1}>Generate Brief</h1>
          <p style={{ color: '#6B7280', fontSize: '13px', marginBottom: '24px' }}>Costs 1 credit · {creditsLeft} remaining</p>

          <div style={s.card}>
            <label style={{ display: 'block', marginBottom: '16px' }}>
              <div style={s.label}>Select Match</div>
              <select
                value={selectedMatchId}
                onChange={e => setSelectedMatchId(e.target.value)}
                style={{ width: '100%', backgroundColor: '#0D1F0F', color: 'white', border: '1px solid #1A7A4A', borderRadius: '8px', padding: '10px 12px', fontSize: '14px', marginTop: '6px' }}
              >
                <option value="">— Pick a match —</option>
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
            </label>

            {selectedMatch && (
              <div style={{ backgroundColor: '#0D1F0F', borderRadius: '8px', padding: '12px', marginBottom: '16px', textAlign: 'center' }}>
                <div style={{ fontSize: '16px', fontWeight: 'bold', marginBottom: '4px' }}>{selectedMatch.home_team} vs {selectedMatch.away_team}</div>
                <div style={{ fontSize: '12px', color: '#6B7280' }}>
                  {selectedMatch.competition?.replace(' 2026/27', '')}
                  {selectedMatch.kickoff ? ' · ' + new Date(selectedMatch.kickoff).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' }) : ''}
                </div>
              </div>
            )}

            {error && <div style={{ color: '#F87171', fontSize: '13px', marginBottom: '12px' }}>{error}</div>}

            <button
              style={{ ...s.btn, width: '100%', opacity: (!selectedMatchId || generating) ? 0.6 : 1, cursor: (!selectedMatchId || generating) ? 'not-allowed' : 'pointer' }}
              onClick={handleGenerate}
              disabled={!selectedMatchId || generating}
            >
              {generating ? 'Generating…' : '⚡ Generate Brief'}
            </button>
          </div>
        </div>
      </main>
    );
  }

  // ── Result ──
  if (screen === 'result' && result) {
    const tabContent = activeTab === 'social' ? result.social : activeTab === 'newsletter' ? result.newsletter : result.brief;
    return (
      <main style={s.page}>
        <div style={{ maxWidth: '640px', margin: '0 auto' }}>
          <button onClick={() => setScreen('dashboard')} style={{ background: 'none', border: 'none', color: '#6B7280', cursor: 'pointer', fontSize: '13px', marginBottom: '20px', padding: 0 }}>← Dashboard</button>
          <h1 style={s.h1}>✅ Brief Ready</h1>
          {selectedMatch && <p style={{ color: '#6B7280', fontSize: '13px', marginBottom: '24px' }}>{selectedMatch.home_team} vs {selectedMatch.away_team}</p>}

          <div style={s.card}>
            <div style={{ display: 'flex', borderBottom: '1px solid #1A3A1A', marginBottom: '16px' }}>
              {(['social', 'newsletter', 'brief'] as const).map(tab => (
                <button key={tab} style={s.tab(activeTab === tab)} onClick={() => setActiveTab(tab)}>
                  {tab === 'social' ? '📱 Social' : tab === 'newsletter' ? '📧 Newsletter' : '📋 Brief'}
                </button>
              ))}
            </div>
            <div style={{ fontSize: '14px', lineHeight: '1.7', whiteSpace: 'pre-wrap', marginBottom: '16px', color: '#E5E7EB' }}>{tabContent}</div>
            <button style={s.btn} onClick={() => handleCopy(tabContent)}>{copied ? '✅ Copied!' : 'Copy'}</button>
          </div>

          <div style={{ display: 'flex', gap: '12px' }}>
            <button style={s.btnOutline} onClick={() => { setScreen('generate'); setResult(null); }}>Generate Another</button>
            {selectedMatch?.slug && (
              <a href={'/matches/' + selectedMatch.slug} style={{ ...s.btnOutline, textDecoration: 'none', display: 'inline-block' }}>View Match Page →</a>
            )}
          </div>
        </div>
      </main>
    );
  }

  return null;
}
