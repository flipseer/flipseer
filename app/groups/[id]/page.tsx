'use client';
import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { createClient } from '@/lib/supabase-browser';

const supabase = createClient();

const COMP_FLAG: Record<string, string> = {
  'EPL 2026/27': '🏴󠁧󠁢󠁥󠁮󠁧󠁿', 'UCL 2026/27': '⭐', 'FA Cup 2026/27': '🏆', 'Liga 1 2026/27': '🇮🇩',
  'Ghana PL 2026/27': '🇬🇭', 'ISL 2026/27': '🇮🇳', 'NPFL 2026/27': '🇳🇬',
};
const COMP_COLOR: Record<string, string> = {
  'EPL 2026/27': '#8B5CF6', 'UCL 2026/27': '#A78BFA', 'FA Cup 2026/27': '#DC2626', 'Liga 1 2026/27': '#CE1126',
  'Ghana PL 2026/27': '#F59E0B', 'ISL 2026/27': '#FF6B35', 'NPFL 2026/27': '#008751',
};
const FLAGS: Record<string, string> = {
  IN: '🇮🇳', ID: '🇮🇩', NG: '🇳🇬', BR: '🇧🇷', AR: '🇦🇷', GB: '🇬🇧', US: '🇺🇸', DE: '🇩🇪', FR: '🇫🇷', ES: '🇪🇸',
  PT: '🇵🇹', IT: '🇮🇹', MX: '🇲🇽', NL: '🇳🇱', TR: '🇹🇷', SA: '🇸🇦', MA: '🇲🇦', JP: '🇯🇵', KR: '🇰🇷', CO: '🇨🇴',
  GH: '🇬🇭', ZA: '🇿🇦', EG: '🇪🇬', PK: '🇵🇰', BD: '🇧🇩', AU: '🇦🇺', CA: '🇨🇦', UZ: '🇺🇿', HR: '🇭🇷', SE: '🇸🇪', NO: '🇳🇴',
};

type Row = { user_id: string; username: string; country: string | null; pts: number; total: number; correct: number };

export default function GroupLeaderboardPage() {
  const params = useParams();
  const router = useRouter();
  const id = (Array.isArray(params?.id) ? params.id[0] : (params?.id as string)) || '';

  const [group, setGroup] = useState<any>(null);
  const [rows, setRows] = useState<Row[]>([]);
  const [userId, setUserId] = useState('');
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [copied, setCopied] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!id) return;
    const load = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        const enc = encodeURIComponent('/groups/' + id);
        router.push('/auth?next=' + enc + '&redirect=' + enc);
        return;
      }
      setUserId(session.user.id);

      const { data: g } = await supabase
        .from('groups')
        .select('id, name, competition, description, invite_code, created_by')
        .eq('id', id)
        .maybeSingle();
      if (!g) { setNotFound(true); setLoading(false); return; }
      setGroup(g);

      const { data: mem } = await supabase.from('group_members').select('user_id').eq('group_id', id);
      const ids: string[] = (mem || []).map((m: any) => m.user_id);
      if (ids.length === 0) { setRows([]); setLoading(false); return; }

      const { data: profs } = await supabase.from('profiles').select('id, username, country').in('id', ids);

      // Points count only for this league's competition (finished, processed matches)
      const stats: Record<string, { pts: number; total: number; correct: number }> = {};
      const PAGE = 1000;
      for (let from = 0; from < 10000; from += PAGE) {
        const { data, error: perr } = await supabase
          .from('predictions')
          .select('user_id, points_earned, base_points, matches!inner(competition)')
          .in('user_id', ids)
          .eq('prediction_processed', true)
          .eq('matches.competition', g.competition)
          .range(from, from + PAGE - 1);
        if (perr || !data) break;
        data.forEach((p: any) => {
          const s = stats[p.user_id] || (stats[p.user_id] = { pts: 0, total: 0, correct: 0 });
          s.pts += p.points_earned || 0;
          s.total += 1;
          if ((p.base_points || 0) > 0) s.correct += 1;
        });
        if (data.length < PAGE) break;
      }

      const list: Row[] = ids.map((uid) => {
        const pr: any = (profs || []).find((x: any) => x.id === uid);
        const s = stats[uid] || { pts: 0, total: 0, correct: 0 };
        return { user_id: uid, username: pr?.username || 'player', country: pr?.country || null, ...s };
      });
      list.sort((a, b) =>
        b.pts - a.pts ||
        (b.total ? b.correct / b.total : 0) - (a.total ? a.correct / a.total : 0) ||
        a.username.localeCompare(b.username));
      setRows(list);
      setLoading(false);
    };
    load();
  }, [id]);

  const inviteLink = group ? 'https://flipseer.com/groups/join/' + group.invite_code : '';

  const copyLink = async () => {
    try { await navigator.clipboard.writeText(inviteLink); }
    catch { window.prompt('Copy this invite link:', inviteLink); return; }
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const shareWhatsApp = () => {
    const comp = group.competition.replace(' 2026/27', '');
    const text = (COMP_FLAG[group.competition] || '⚽') + ' Join my private ' + comp + ' prediction league on Flipseer!\n\n*' + group.name + '*\n\nFree forever. No betting.\n\n👉 ' + inviteLink;
    window.open('https://wa.me/?text=' + encodeURIComponent(text), '_blank');
  };

  const leave = async () => {
    if (!confirm('Leave "' + group.name + '"?')) return;
    setLeaving(true);
    setError('');
    const { data, error: lerr } = await supabase
      .from('group_members').delete().eq('group_id', id).eq('user_id', userId).select();
    if (lerr || !data || data.length === 0) {
      setError('Could not leave the league. Try again.');
      setLeaving(false);
      return;
    }
    router.push('/groups');
  };

  const shell: React.CSSProperties = { backgroundColor: '#02081F', minHeight: '100vh', color: 'white', fontFamily: "-apple-system,'Segoe UI',Arial,sans-serif" };

  if (loading) return (
    <main style={{ ...shell, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <div style={{ textAlign: 'center', color: '#6B7280' }}><div style={{ fontSize: 48, marginBottom: 12 }}>⚽</div><p>Loading leaderboard...</p></div>
    </main>
  );

  if (notFound || !group) return (
    <main style={{ ...shell, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24 }}>
      <div style={{ textAlign: 'center', maxWidth: 360 }}>
        <div style={{ fontSize: 48, marginBottom: 12 }}>🔍</div>
        <p style={{ fontSize: 16, fontWeight: 700, margin: '0 0 8px' }}>League not found</p>
        <p style={{ fontSize: 13, color: '#9CA3AF', margin: '0 0 20px' }}>It may have been deleted, or you may not be a member.</p>
        <Link href="/groups" style={{ color: '#2E9E5E', fontWeight: 700, textDecoration: 'none' }}>Back to my leagues →</Link>
      </div>
    </main>
  );

  const color = COMP_COLOR[group.competition] || '#2E9E5E';
  const flag = COMP_FLAG[group.competition] || '⚽';
  const isOwner = group.created_by === userId;
  const medal = (i: number) => (i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : null);

  return (
    <main style={{ ...shell, paddingBottom: 60 }}>
      <div style={{ background: 'linear-gradient(180deg, #0D2B14 0%, #02081F 100%)', borderBottom: '1px solid #1A3A1A', padding: '20px 16px 22px' }}>
        <div style={{ maxWidth: 600, margin: '0 auto' }}>
          <Link href="/groups" style={{ color: '#6B7280', fontSize: 13, textDecoration: 'none' }}>← My leagues</Link>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginTop: 12 }}>
            <div style={{ width: 48, height: 48, borderRadius: '50%', backgroundColor: color + '20', border: '2px solid ' + color + '60', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 22, flexShrink: 0 }}>{flag}</div>
            <div style={{ minWidth: 0 }}>
              <h1 style={{ fontSize: 22, fontWeight: 800, margin: 0, letterSpacing: '-0.5px', wordBreak: 'break-word' }}>{group.name}</h1>
              <div style={{ fontSize: 12, color: '#6B7280', marginTop: 2 }}>
                {group.competition} · {rows.length} member{rows.length === 1 ? '' : 's'}
              </div>
            </div>
          </div>
          {group.description && <p style={{ fontSize: 13, color: '#9CA3AF', margin: '10px 0 0' }}>{group.description}</p>}
        </div>
      </div>

      <div style={{ maxWidth: 600, margin: '0 auto', padding: '0 16px' }}>
        <div style={{ marginTop: 16, backgroundColor: '#0D1A0F', border: '1px solid ' + color + '30', borderRadius: 12, padding: '12px 14px' }}>
          <div style={{ fontSize: 11, color: '#4B5563', marginBottom: 6 }}>Invite code</div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <code style={{ fontSize: 15, fontWeight: 800, color, backgroundColor: color + '15', padding: '4px 10px', borderRadius: 6, letterSpacing: 1 }}>{group.invite_code}</code>
            <button onClick={copyLink} style={{ backgroundColor: '#1A2A1A', border: '1px solid #2A3A2A', color: copied ? '#2E9E5E' : '#9CA3AF', borderRadius: 7, padding: '6px 12px', fontSize: 12, fontWeight: 700, cursor: 'pointer' }}>
              {copied ? '✓ Copied' : '📋 Copy link'}
            </button>
            <button onClick={shareWhatsApp} style={{ backgroundColor: '#128C7E', border: 'none', color: 'white', borderRadius: 7, padding: '6px 12px', fontSize: 12, fontWeight: 800, cursor: 'pointer' }}>
              📱 WhatsApp
            </button>
          </div>
        </div>

        <h2 style={{ fontSize: 15, fontWeight: 800, margin: '24px 0 4px' }}>🏆 Leaderboard</h2>
        <p style={{ fontSize: 12, color: '#6B7280', margin: '0 0 12px' }}>
          Points from {group.competition} matches only. Updates after each result.
        </p>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {rows.map((r, i) => {
            const me = r.user_id === userId;
            const acc = r.total ? Math.round((r.correct / r.total) * 100) : 0;
            return (
              <div key={r.user_id} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '10px 14px', backgroundColor: me ? color + '12' : '#0D1A0F', border: '1px solid ' + (me ? color + '60' : '#1A3A1A'), borderRadius: 10 }}>
                <span style={{ minWidth: 28, fontSize: 16, textAlign: 'center' }}>{medal(i) || <span style={{ color: '#4B5563', fontSize: 13 }}>#{i + 1}</span>}</span>
                <span style={{ fontSize: 18 }}>{FLAGS[r.country || ''] || '🌍'}</span>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <Link href={'/u/' + r.username} style={{ fontSize: 14, fontWeight: 700, color: me ? color : '#E5E7EB', textDecoration: 'none' }}>@{r.username}</Link>
                  <div style={{ fontSize: 11, color: '#6B7280', marginTop: 2 }}>
                    {r.total} scored · {acc}% correct
                  </div>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <div style={{ fontSize: 18, fontWeight: 800, color }}>{r.pts}</div>
                  <div style={{ fontSize: 10, color: '#4B5563' }}>pts</div>
                </div>
              </div>
            );
          })}
        </div>

        {rows.every(r => r.total === 0) && (
          <p style={{ fontSize: 12, color: '#6B7280', textAlign: 'center', marginTop: 16 }}>
            No scored matches yet. Make your picks on <Link href="/predict" style={{ color: '#2E9E5E' }}>/predict</Link> and points appear after results.
          </p>
        )}

        {error && <div style={{ marginTop: 16, backgroundColor: '#2B0D0D', border: '1px solid #9E2E2E', borderRadius: 8, padding: '10px 14px', fontSize: 13, color: '#F87171' }}>{error}</div>}

        {!isOwner && (
          <button onClick={leave} disabled={leaving} style={{ marginTop: 24, width: '100%', padding: 10, backgroundColor: 'transparent', border: '1px solid #1A3A1A', color: '#6B7280', borderRadius: 8, fontSize: 13, cursor: 'pointer' }}>
            {leaving ? 'Leaving...' : 'Leave league'}
          </button>
        )}
      </div>
    </main>
  );
}
