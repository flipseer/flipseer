'use client';
import { useState, useEffect, useCallback } from 'react';
import { createClient } from '@/lib/supabase-browser';

const supabase = createClient();

const COUNTRY_FLAGS: { [key: string]: string } = {
  'IN': '🇮🇳', 'BR': '🇧🇷', 'AR': '🇦🇷', 'FR': '🇫🇷', 'DE': '🇩🇪',
  'GB': '🏴󠁧󠁢󠁥󠁮󠁧󠁿', 'ES': '🇪🇸', 'PT': '🇵🇹', 'NG': '🇳🇬', 'ID': '🇮🇩',
  'US': '🇺🇸', 'MX': '🇲🇽', 'JP': '🇯🇵', 'MA': '🇲🇦', 'GH': '🇬🇭', 'TR': '🇹🇷',
};

type League = {
  id: string;
  name: string;
  code: string;
  competition: string | null;
  created_by: string;
  created_at: string;
  member_count?: number;
};

type Member = {
  user_id: string;
  username: string;
  country: string | null;
  total_points: number;
  prediction_count: number;
};

function generateCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 6; i++) code += chars[Math.floor(Math.random() * chars.length)];
  return code;
}

// ── Leaderboard view ─────────────────────────────────────────────────────────
function LeagueView({ league, userId, onBack, onLeave }: {
  league: League; userId: string; onBack: () => void; onLeave: () => void;
}) {
  const [members, setMembers] = useState<Member[]>([]);
  const [loading, setLoading] = useState(true);
  const [inviteCopied, setInviteCopied] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const [actionError, setActionError] = useState('');

  const inviteUrl = `https://flipseer.com/leagues?join=${league.code}`;
  const inviteText = `Join my private Flipseer league "${league.name}"!\n\nUse code: ${league.code}\nOr join directly: ${inviteUrl}\n\nFree. No betting. Pure football. #Flipseer`;

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      const { data } = await supabase
        .from('private_league_leaderboard')
        .select('*')
        .eq('league_id', league.id)
        .order('total_points', { ascending: false });
      setMembers(data || []);
      setLoading(false);
    };
    load();
  }, [league.id]);

  const handleLeave = async () => {
    if (!confirm(`Leave "${league.name}"?`)) return;
    setLeaving(true);
    setActionError('');
    const { data, error } = await supabase
      .from('private_league_members')
      .delete()
      .eq('league_id', league.id)
      .eq('user_id', userId)
      .select();
    if (error || !data || data.length === 0) {
      setActionError('Could not leave the league. Try again.');
      setLeaving(false);
      return;
    }
    onLeave();
  };

  const handleDelete = async () => {
    if (!confirm(`Delete "${league.name}" for everyone?`)) return;
    setActionError('');
    const { data, error } = await supabase.from('private_leagues').delete().eq('id', league.id).select();
    if (error || !data || data.length === 0) {
      setActionError('Could not delete the league. Try again.');
      return;
    }
    onLeave();
  };

  const isOwner = league.created_by === userId;

  return (
    <div>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '20px' }}>
        <button onClick={onBack} style={{ background: 'none', border: 'none', color: '#6B7280', cursor: 'pointer', fontSize: '20px', padding: '4px' }}>←</button>
        <div style={{ flex: 1 }}>
          <h2 style={{ fontFamily: 'Georgia, serif', fontSize: '20px', margin: 0 }}>{league.name}</h2>
          {league.competition && <div style={{ fontSize: '11px', color: '#6B7280', marginTop: '2px' }}>{league.competition}</div>}
        </div>
        <span style={{ fontSize: '11px', backgroundColor: '#1A3A1A', color: '#2E9E5E', padding: '4px 10px', borderRadius: '999px', fontWeight: 'bold', letterSpacing: 1 }}>
          {league.code}
        </span>
      </div>

      {/* Invite row */}
      <div style={{ backgroundColor: '#071A09', border: '1px solid #1A7A4A', borderRadius: '12px', padding: '14px 16px', marginBottom: '20px', display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
        <div style={{ flex: 1, minWidth: '160px' }}>
          <div style={{ fontSize: '11px', color: '#4B5563', marginBottom: '2px', letterSpacing: 1 }}>INVITE CODE</div>
          <div style={{ fontSize: '20px', fontWeight: 'bold', color: '#2E9E5E', letterSpacing: '4px' }}>{league.code}</div>
        </div>
        <div style={{ display: 'flex', gap: '8px' }}>
          <a href={`https://wa.me/?text=${encodeURIComponent(inviteText)}`} target="_blank" rel="noopener noreferrer"
            style={{ padding: '8px 14px', backgroundColor: '#25D366', color: 'white', borderRadius: '8px', textDecoration: 'none', fontSize: '13px', fontWeight: 'bold' }}>
            📱 Invite
          </a>
          <button onClick={() => { navigator.clipboard.writeText(inviteUrl).catch(() => {}); setInviteCopied(true); setTimeout(() => setInviteCopied(false), 2000); }}
            style={{ padding: '8px 14px', backgroundColor: 'transparent', color: inviteCopied ? '#2E9E5E' : '#9CA3AF', border: '1px solid #1A3A1A', borderRadius: '8px', fontSize: '13px', cursor: 'pointer', fontWeight: 'bold' }}>
            {inviteCopied ? '✅ Copied' : '🔗 Copy Link'}
          </button>
        </div>
      </div>

      {/* Leaderboard */}
      <div style={{ backgroundColor: '#0D2B14', border: '1px solid #1A3A1A', borderRadius: '14px', padding: '20px', marginBottom: '20px' }}>
        <h3 style={{ fontFamily: 'Georgia, serif', fontSize: '17px', margin: '0 0 16px 0' }}>
          🏆 Leaderboard · {members.length} member{members.length !== 1 ? 's' : ''}
        </h3>
        {loading ? (
          <div style={{ color: '#4B5563', textAlign: 'center', padding: '24px' }}>Loading...</div>
        ) : members.length === 0 ? (
          <div style={{ color: '#4B5563', textAlign: 'center', padding: '24px' }}>No members yet. Share the invite code!</div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            {members.map((m, i) => {
              const flag = COUNTRY_FLAGS[m.country || ''] || '🌍';
              const medal = i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : null;
              return (
                <div key={m.user_id} style={{
                  display: 'flex', alignItems: 'center', gap: '12px',
                  padding: '10px 14px', backgroundColor: i === 0 ? '#071A09' : '#061008',
                  borderRadius: '10px', border: i === 0 ? '1px solid #2E9E5E' : '1px solid #1A3A1A',
                }}>
                  <span style={{ fontSize: '16px', minWidth: '24px' }}>{medal || <span style={{ color: '#4B5563', fontSize: '13px' }}>#{i + 1}</span>}</span>
                  <span style={{ fontSize: '18px' }}>{flag}</span>
                  <div style={{ flex: 1 }}>
                    <a href={`/u/${m.username}`} style={{ fontSize: '14px', fontWeight: 'bold', color: '#2E9E5E', textDecoration: 'none' }}>
                      @{m.username}
                    </a>
                    <div style={{ fontSize: '11px', color: '#6B7280', marginTop: '2px' }}>
                      {m.prediction_count} prediction{m.prediction_count !== 1 ? 's' : ''}
                    </div>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <div style={{ fontSize: '18px', fontWeight: 'bold', color: '#2E9E5E' }}>{m.total_points}</div>
                    <div style={{ fontSize: '10px', color: '#4B5563' }}>pts</div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {actionError && (
        <div style={{ backgroundColor: 'rgba(239,68,68,0.1)', border: '1px solid #EF4444', borderRadius: '8px', padding: '10px 14px', marginBottom: '12px', fontSize: '13px', color: '#EF4444' }}>
          {actionError}
        </div>
      )}
      {/* Leave / Delete */}
      <div style={{ display: 'flex', gap: '8px' }}>
        {isOwner ? (
          <button onClick={handleDelete} style={{ flex: 1, padding: '10px', backgroundColor: 'transparent', border: '1px solid #7F1D1D', color: '#EF4444', borderRadius: '8px', fontSize: '13px', cursor: 'pointer' }}>
            Delete League
          </button>
        ) : (
          <button onClick={handleLeave} disabled={leaving} style={{ flex: 1, padding: '10px', backgroundColor: 'transparent', border: '1px solid #1A3A1A', color: '#6B7280', borderRadius: '8px', fontSize: '13px', cursor: 'pointer' }}>
            {leaving ? 'Leaving...' : 'Leave League'}
          </button>
        )}
      </div>
    </div>
  );
}

// ── Main page ────────────────────────────────────────────────────────────────
export default function LeaguesPage() {
  const [user, setUser] = useState<any>(null);
  const [authChecked, setAuthChecked] = useState(false);
  const [myLeagues, setMyLeagues] = useState<League[]>([]);
  const [activeLeague, setActiveLeague] = useState<League | null>(null);
  const [screen, setScreen] = useState<'list' | 'create' | 'join'>('list');
  const [loading, setLoading] = useState(true);

  // Create form
  const [createName, setCreateName] = useState('');
  const [createComp, setCreateComp] = useState('');
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState('');

  // Join form
  const [joinCode, setJoinCode] = useState('');
  const [joining, setJoining] = useState(false);
  const [joinError, setJoinError] = useState('');
  const [pendingCode, setPendingCode] = useState('');

  const loadLeagues = useCallback(async (uid: string) => {
    // Get leagues user is a member of
    const { data: memberRows } = await supabase
      .from('private_league_members')
      .select('league_id')
      .eq('user_id', uid);

    if (!memberRows || memberRows.length === 0) { setMyLeagues([]); setLoading(false); return; }

    const ids = memberRows.map(r => r.league_id);
    const { data: leagues } = await supabase
      .from('private_leagues')
      .select('*')
      .in('id', ids)
      .order('created_at', { ascending: false });

    // Get member counts
    if (leagues) {
      const counts: Record<string, number> = {};
      const { data: allMembers } = await supabase
        .from('private_league_members')
        .select('league_id')
        .in('league_id', ids);
      (allMembers || []).forEach((r: any) => { counts[r.league_id] = (counts[r.league_id] || 0) + 1; });
      setMyLeagues(leagues.map(l => ({ ...l, member_count: counts[l.id] || 0 })));
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    const init = async () => {
      // Invite code from ?join= (or saved earlier, before the person signed in)
      const params = new URLSearchParams(window.location.search);
      let invite = (params.get('join') || '').toUpperCase().slice(0, 6);
      try {
        if (invite) localStorage.setItem('flipseer_pending_league', invite);
        else invite = localStorage.getItem('flipseer_pending_league') || '';
      } catch {}

      const { data: { session } } = await supabase.auth.getSession();
      setAuthChecked(true);
      if (!session) { setPendingCode(invite); setLoading(false); return; }
      setUser(session.user);

      if (invite) {
        setJoinCode(invite);
        setScreen('join');
      }
      if (params.get('join')) window.history.replaceState({}, '', window.location.pathname);

      await loadLeagues(session.user.id);
    };
    init();
  }, [loadLeagues]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !createName.trim()) return;
    setCreating(true);
    setCreateError('');

    let data: any = null;
    let error: any = null;
    for (let attempt = 0; attempt < 5; attempt++) {
      const res = await supabase
        .from('private_leagues')
        .insert({ name: createName.trim(), code: generateCode(), competition: createComp || null, created_by: user.id })
        .select()
        .single();
      data = res.data; error = res.error;
      if (!error || error.code !== '23505') break; // retry only on duplicate code
    }

    if (error || !data) { setCreateError('Failed to create. Try again.'); setCreating(false); return; }

    // Auto-join as creator; undo the league if that fails
    const { error: memberErr } = await supabase.from('private_league_members').insert({ league_id: data.id, user_id: user.id });
    if (memberErr) {
      await supabase.from('private_leagues').delete().eq('id', data.id);
      setCreateError('Failed to create. Try again.');
      setCreating(false);
      return;
    }

    setCreateName('');
    setCreateComp('');
    setCreating(false);
    await loadLeagues(user.id);
    setActiveLeague({ ...data, member_count: 1 });
    setScreen('list');
  };

  const handleJoin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !joinCode.trim()) return;
    setJoining(true);
    setJoinError('');

    const { data: league } = await supabase
      .from('private_leagues')
      .select('*')
      .eq('code', joinCode.trim().toUpperCase())
      .single();

    if (!league) { setJoinError('Code not found. Check and try again.'); setJoining(false); return; }

    const { error } = await supabase
      .from('private_league_members')
      .insert({ league_id: league.id, user_id: user.id });

    if (error && error.code !== '23505') { // 23505 = already a member
      setJoinError('Failed to join. Try again.');
      setJoining(false);
      return;
    }

    setJoinCode('');
    setJoining(false);
    try { localStorage.removeItem('flipseer_pending_league'); } catch {}
    await loadLeagues(user.id);
    setActiveLeague(league);
    setScreen('list');
  };

  // ── Not signed in ──
  if (authChecked && !user) {
    return (
      <main style={{ backgroundColor: '#0D1F0F', minHeight: '100vh', fontFamily: 'Arial, sans-serif', color: 'white', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div style={{ textAlign: 'center', padding: '40px 20px', maxWidth: '400px' }}>
          <div style={{ fontSize: '48px', marginBottom: '16px' }}>🏆</div>
          <h1 style={{ fontFamily: 'Georgia, serif', fontSize: '24px', marginBottom: '10px' }}>Private Leagues</h1>
          <p style={{ color: '#6B7280', fontSize: '14px', marginBottom: '24px', lineHeight: '1.6' }}>
            Compete with friends in a private league. Create one, share the code, and see who calls it best.
          </p>
          {pendingCode && (
            <p style={{ color: '#2E9E5E', fontSize: '14px', fontWeight: 'bold', marginBottom: '20px' }}>
              You have been invited to a league (code {pendingCode}). Sign in, then open Leagues to join.
            </p>
          )}
          <a href="/auth" style={{ display: 'inline-block', backgroundColor: '#2E9E5E', color: 'white', padding: '14px 32px', borderRadius: '10px', textDecoration: 'none', fontSize: '15px', fontWeight: 'bold' }}>
            Sign in free →
          </a>
          <p style={{ color: '#4B5563', fontSize: '12px', marginTop: '10px' }}>Free forever · No card · No betting</p>
        </div>
      </main>
    );
  }

  // ── Loading ──
  if (!authChecked || loading) {
    return (
      <main style={{ backgroundColor: '#0D1F0F', minHeight: '100vh', fontFamily: 'Arial, sans-serif', color: 'white', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div style={{ color: '#4B5563', fontSize: '14px' }}>Loading leagues...</div>
      </main>
    );
  }

  return (
    <main style={{ backgroundColor: '#0D1F0F', minHeight: '100vh', fontFamily: 'Arial, sans-serif', color: 'white', paddingBottom: '60px' }}>

      {/* Header */}
      <section style={{ background: 'linear-gradient(180deg, #0D2B14 0%, #0D1F0F 100%)', padding: '40px 20px 24px', textAlign: 'center', borderBottom: '1px solid #1A3A1A' }}>
        <div style={{ fontSize: '36px', marginBottom: '10px' }}>🏆</div>
        <h1 style={{ fontFamily: 'Georgia, serif', fontSize: '26px', margin: '0 0 8px 0' }}>Private Leagues</h1>
        <p style={{ color: '#6B7280', fontSize: '13px', margin: 0, maxWidth: '360px', display: 'inline-block' }}>
          Compete with friends. Create a league, share the code, track the standings.
        </p>
      </section>

      <div style={{ maxWidth: '640px', margin: '0 auto', padding: '28px 20px 0' }}>

        {/* League detail view */}
        {activeLeague ? (
          <LeagueView
            league={activeLeague}
            userId={user.id}
            onBack={() => setActiveLeague(null)}
            onLeave={async () => { setActiveLeague(null); await loadLeagues(user.id); }}
          />
        ) : (

          <>
            {/* Action tabs */}
            {screen !== 'list' ? null : (
              <div style={{ display: 'flex', gap: '8px', marginBottom: '24px' }}>
                <button onClick={() => setScreen('create')} style={{
                  flex: 1, padding: '12px', borderRadius: '10px', border: '1px solid #2E9E5E',
                  backgroundColor: '#071A09', color: '#2E9E5E', fontSize: '14px', fontWeight: 'bold', cursor: 'pointer',
                }}>
                  + Create League
                </button>
                <button onClick={() => setScreen('join')} style={{
                  flex: 1, padding: '12px', borderRadius: '10px', border: '1px solid #1A7A4A',
                  backgroundColor: 'transparent', color: '#9CA3AF', fontSize: '14px', fontWeight: 'bold', cursor: 'pointer',
                }}>
                  🔑 Join with Code
                </button>
              </div>
            )}

            {/* Create form */}
            {screen === 'create' && (
              <div style={{ backgroundColor: '#0D2B14', border: '1px solid #1A7A4A', borderRadius: '14px', padding: '24px', marginBottom: '24px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '20px' }}>
                  <button onClick={() => { setScreen('list'); setCreateError(''); }} style={{ background: 'none', border: 'none', color: '#6B7280', cursor: 'pointer', fontSize: '20px' }}>←</button>
                  <h2 style={{ fontFamily: 'Georgia, serif', fontSize: '18px', margin: 0 }}>Create a League</h2>
                </div>
                <form onSubmit={handleCreate}>
                  <div style={{ marginBottom: '14px' }}>
                    <label style={{ fontSize: '11px', color: '#4B5563', letterSpacing: 1, textTransform: 'uppercase', display: 'block', marginBottom: '6px' }}>League Name</label>
                    <input
                      type="text" placeholder="e.g. Office EPL 2026" value={createName}
                      onChange={e => setCreateName(e.target.value)} required maxLength={50}
                      style={{ width: '100%', padding: '12px 14px', borderRadius: '8px', border: '1px solid #1A3A1A', backgroundColor: '#061008', color: 'white', fontSize: '14px', boxSizing: 'border-box' }}
                    />
                  </div>
                  <div style={{ marginBottom: '20px' }}>
                    <label style={{ fontSize: '11px', color: '#4B5563', letterSpacing: 1, textTransform: 'uppercase', display: 'block', marginBottom: '6px' }}>Competition (optional)</label>
                    <select value={createComp} onChange={e => setCreateComp(e.target.value)}
                      style={{ width: '100%', padding: '12px 14px', borderRadius: '8px', border: '1px solid #1A3A1A', backgroundColor: '#061008', color: createComp ? 'white' : '#6B7280', fontSize: '14px', boxSizing: 'border-box' }}>
                      <option value="">All competitions</option>
                      <option value="EPL 2026/27">EPL</option>
                      <option value="UCL 2026/27">UCL</option>
                      <option value="FA Cup 2026/27">FA Cup</option>
                      <option value="Liga 1 2026/27">Liga 1</option>
                      <option value="Ghana PL 2026/27">Ghana PL</option>
                      <option value="ISL 2026/27">ISL</option>
                    </select>
                  </div>
                  {createError && (
                    <div style={{ backgroundColor: 'rgba(239,68,68,0.1)', border: '1px solid #EF4444', borderRadius: '8px', padding: '10px 14px', marginBottom: '14px', fontSize: '13px', color: '#EF4444' }}>
                      {createError}
                    </div>
                  )}
                  <button type="submit" disabled={creating || !createName.trim()} style={{
                    width: '100%', padding: '14px', borderRadius: '10px',
                    backgroundColor: creating || !createName.trim() ? '#1A3A1A' : '#2E9E5E',
                    color: creating || !createName.trim() ? '#4B5563' : 'white',
                    border: 'none', fontSize: '15px', fontWeight: 'bold',
                    cursor: creating || !createName.trim() ? 'not-allowed' : 'pointer',
                  }}>
                    {creating ? 'Creating...' : 'Create League →'}
                  </button>
                </form>
              </div>
            )}

            {/* Join form */}
            {screen === 'join' && (
              <div style={{ backgroundColor: '#0D2B14', border: '1px solid #1A7A4A', borderRadius: '14px', padding: '24px', marginBottom: '24px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '20px' }}>
                  <button onClick={() => { setScreen('list'); setJoinError(''); }} style={{ background: 'none', border: 'none', color: '#6B7280', cursor: 'pointer', fontSize: '20px' }}>←</button>
                  <h2 style={{ fontFamily: 'Georgia, serif', fontSize: '18px', margin: 0 }}>Join with Code</h2>
                </div>
                <form onSubmit={handleJoin}>
                  <div style={{ marginBottom: '20px' }}>
                    <label style={{ fontSize: '11px', color: '#4B5563', letterSpacing: 1, textTransform: 'uppercase', display: 'block', marginBottom: '6px' }}>Enter Invite Code</label>
                    <input
                      type="text" placeholder="e.g. EPL42X" value={joinCode}
                      onChange={e => setJoinCode(e.target.value.toUpperCase())} required maxLength={6}
                      style={{ width: '100%', padding: '16px 14px', borderRadius: '8px', border: '1px solid #1A3A1A', backgroundColor: '#061008', color: 'white', fontSize: '22px', fontWeight: 'bold', letterSpacing: '6px', textAlign: 'center', boxSizing: 'border-box' }}
                    />
                  </div>
                  {joinError && (
                    <div style={{ backgroundColor: 'rgba(239,68,68,0.1)', border: '1px solid #EF4444', borderRadius: '8px', padding: '10px 14px', marginBottom: '14px', fontSize: '13px', color: '#EF4444' }}>
                      {joinError}
                    </div>
                  )}
                  <button type="submit" disabled={joining || joinCode.length < 4} style={{
                    width: '100%', padding: '14px', borderRadius: '10px',
                    backgroundColor: joining || joinCode.length < 4 ? '#1A3A1A' : '#2E9E5E',
                    color: joining || joinCode.length < 4 ? '#4B5563' : 'white',
                    border: 'none', fontSize: '15px', fontWeight: 'bold',
                    cursor: joining || joinCode.length < 4 ? 'not-allowed' : 'pointer',
                  }}>
                    {joining ? 'Joining...' : 'Join League →'}
                  </button>
                </form>
              </div>
            )}

            {/* My leagues list */}
            {screen === 'list' && (
              <>
                {myLeagues.length === 0 ? (
                  <div style={{ textAlign: 'center', padding: '48px 20px', backgroundColor: '#0D2B14', borderRadius: '14px', border: '1px solid #1A3A1A' }}>
                    <div style={{ fontSize: '48px', marginBottom: '12px' }}>🏆</div>
                    <p style={{ color: '#6B7280', fontSize: '14px', margin: '0 0 8px 0' }}>No leagues yet.</p>
                    <p style={{ color: '#4B5563', fontSize: '12px', margin: 0 }}>Create one and invite your friends to compete!</p>
                  </div>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                    {myLeagues.map(league => (
                      <button key={league.id} onClick={() => setActiveLeague(league)} style={{
                        display: 'flex', alignItems: 'center', gap: '14px',
                        backgroundColor: '#0D2B14', border: '1px solid #1A3A1A', borderRadius: '12px',
                        padding: '16px', textAlign: 'left', cursor: 'pointer', color: 'white',
                        width: '100%',
                      }}>
                        <div style={{ flex: 1 }}>
                          <div style={{ fontSize: '15px', fontWeight: 'bold', marginBottom: '4px' }}>{league.name}</div>
                          <div style={{ fontSize: '12px', color: '#6B7280' }}>
                            {league.member_count} member{league.member_count !== 1 ? 's' : ''}
                            {league.competition ? ` · ${league.competition.replace(' 2026/27', '')}` : ' · All competitions'}
                            {league.created_by === user.id ? ' · Owner' : ''}
                          </div>
                        </div>
                        <div style={{ textAlign: 'right' }}>
                          <div style={{ fontSize: '12px', color: '#2E9E5E', fontWeight: 'bold', letterSpacing: 2, marginBottom: '4px' }}>{league.code}</div>
                          <div style={{ color: '#4B5563', fontSize: '16px' }}>›</div>
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </>
            )}
          </>
        )}
      </div>
    </main>
  );
}
