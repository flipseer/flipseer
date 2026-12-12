'use client';
import { useEffect, useState } from 'react';
import { createClient } from '@/lib/supabase-browser';

const supabase = createClient();

const TABS = [
  { key: 'all', label: 'All time', color: '#2E9E5E' },
  { key: 'EPL 2026/27', label: 'EPL', color: '#8B5CF6' },
  { key: 'UCL 2026/27', label: 'UCL', color: '#A78BFA' },
  { key: 'FA Cup 2026/27', label: 'FA Cup', color: '#DC2626' },
  { key: 'Liga 1 2026/27', label: 'Liga 1', color: '#CE1126' },
  { key: 'Ghana PL 2026/27', label: 'Ghana PL', color: '#F59E0B' },
  { key: 'ISL 2026/27', label: 'ISL', color: '#FF6B35' },
  { key: 'NPFL 2026/27', label: 'NPFL', color: '#008751' },
];

const FLAGS: Record<string, string> = {
  IN: '🇮🇳', ID: '🇮🇩', NG: '🇳🇬', BR: '🇧🇷', AR: '🇦🇷', GB: '🇬🇧', US: '🇺🇸', DE: '🇩🇪', FR: '🇫🇷', ES: '🇪🇸',
  PT: '🇵🇹', IT: '🇮🇹', MX: '🇲🇽', NL: '🇳🇱', TR: '🇹🇷', SA: '🇸🇦', MA: '🇲🇦', JP: '🇯🇵', KR: '🇰🇷', CO: '🇨🇴',
  GH: '🇬🇭', ZA: '🇿🇦', EG: '🇪🇬', PK: '🇵🇰', BD: '🇧🇩', AU: '🇦🇺', CA: '🇨🇦', UZ: '🇺🇿', HR: '🇭🇷', SE: '🇸🇪', NO: '🇳🇴',
};

type Row = { id: string; username: string; country: string | null; pts: number; total: number; acc: number };

export default function LeaderboardClient(_props: any) {
  const [tab, setTab] = useState('all');
  const [rows, setRows] = useState<Row[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [me, setMe] = useState('');

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => setMe(session?.user?.id || ''));
  }, []);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      setLoading(true);
      setError('');
      let list: Row[] = [];
      if (tab === 'all') {
        const { data, error: e } = await supabase
          .from('profiles')
          .select('id, username, country, total_points, prediction_count, accuracy_pct')
          .gt('prediction_count', 0)
          .order('total_points', { ascending: false })
          .limit(100);
        if (e) setError('Could not load the leaderboard. Try again.');
        list = (data || []).map((p: any) => ({
          id: p.id, username: p.username, country: p.country,
          pts: p.total_points || 0, total: p.prediction_count || 0, acc: Math.round(p.accuracy_pct || 0),
        }));
      } else {
        const { data, error: e } = await supabase.rpc('competition_leaderboard', { comp: tab, lim: 100 });
        if (e) setError('This competition leaderboard is not available yet.');
        list = (data || []).map((p: any) => ({
          id: p.user_id, username: p.username, country: p.country,
          pts: Number(p.pts) || 0, total: Number(p.total) || 0,
          acc: Number(p.total) ? Math.round((Number(p.correct) / Number(p.total)) * 100) : 0,
        }));
      }
      if (!cancelled) { setRows(list); setLoading(false); }
    };
    load();
    return () => { cancelled = true; };
  }, [tab]);

  const active = TABS.find(t => t.key === tab) || TABS[0];
  const medal = (i: number) => (i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : null);

  return (
    <main style={{ backgroundColor: '#02081F', minHeight: '100vh', color: 'white', fontFamily: "-apple-system,'Segoe UI',Arial,sans-serif", paddingBottom: 60 }}>
      <div style={{ background: 'linear-gradient(180deg, #0D2B14 0%, #02081F 100%)', borderBottom: '1px solid #1A3A1A', padding: '24px 16px' }}>
        <div style={{ maxWidth: 640, margin: '0 auto' }}>
          <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: 2, color: '#2E9E5E', marginBottom: 4 }}>FLIPSEER</div>
          <h1 style={{ fontSize: 24, fontWeight: 800, margin: 0, letterSpacing: '-0.5px' }}>Leaderboard</h1>
          <p style={{ fontSize: 13, color: '#6B7280', margin: '6px 0 0' }}>The best football forecasters, ranked by points. No betting.</p>
        </div>
      </div>

      <div style={{ maxWidth: 640, margin: '0 auto', padding: '0 16px' }}>
        <div style={{ display: 'flex', gap: 6, overflowX: 'auto', padding: '16px 0 4px' }}>
          {TABS.map(t => (
            <button key={t.key} onClick={() => setTab(t.key)}
              style={{ flexShrink: 0, padding: '7px 14px', borderRadius: 999, fontSize: 12, fontWeight: tab === t.key ? 700 : 500, cursor: 'pointer',
                border: '1px solid ' + (tab === t.key ? t.color : '#1A3A1A'),
                backgroundColor: tab === t.key ? t.color + '22' : 'transparent',
                color: tab === t.key ? t.color : '#9CA3AF' }}>
              {t.label}
            </button>
          ))}
        </div>

        {loading ? (
          <div style={{ textAlign: 'center', color: '#6B7280', padding: 40, fontSize: 14 }}>Loading...</div>
        ) : error ? (
          <div style={{ marginTop: 16, backgroundColor: '#2B0D0D', border: '1px solid #9E2E2E', borderRadius: 8, padding: '12px 14px', fontSize: 13, color: '#F87171' }}>{error}</div>
        ) : rows.length === 0 ? (
          <div style={{ textAlign: 'center', color: '#6B7280', padding: 40, fontSize: 14, border: '1px dashed #1A3A1A', borderRadius: 12, marginTop: 16 }}>
            No scored predictions yet{tab === 'all' ? '' : ' for ' + active.label}.<br />
            <a href="/predict" style={{ color: '#2E9E5E', fontWeight: 700, textDecoration: 'none' }}>Make a prediction →</a>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 12 }}>
            {rows.map((r, i) => {
              const mine = r.id === me;
              return (
                <div key={r.id} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '10px 14px', backgroundColor: mine ? active.color + '12' : '#0D1A0F', border: '1px solid ' + (mine ? active.color + '60' : '#1A3A1A'), borderRadius: 10 }}>
                  <span style={{ minWidth: 28, fontSize: 16, textAlign: 'center' }}>{medal(i) || <span style={{ color: '#4B5563', fontSize: 13 }}>#{i + 1}</span>}</span>
                  <span style={{ fontSize: 18 }}>{FLAGS[r.country || ''] || '🌍'}</span>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <a href={'/u/' + r.username} style={{ fontSize: 14, fontWeight: 700, color: mine ? active.color : '#E5E7EB', textDecoration: 'none' }}>@{r.username}</a>
                    <div style={{ fontSize: 11, color: '#6B7280', marginTop: 2 }}>{r.total} scored · {r.acc}% correct</div>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <div style={{ fontSize: 18, fontWeight: 800, color: active.color }}>{r.pts}</div>
                    <div style={{ fontSize: 10, color: '#4B5563' }}>pts</div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </main>
  );
}
