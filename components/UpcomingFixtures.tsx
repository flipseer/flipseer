import Link from 'next/link';
import { createClient } from '@supabase/supabase-js';

// Server component: next upcoming/live fixtures for one competition, with deep links.
// Drop it into any league hub page:
//   <UpcomingFixtures competition="EPL 2026/27" title="Next Premier League fixtures" />

type Props = {
  competition: string;   // exact DB key, e.g. 'EPL 2026/27'
  title?: string;
  limit?: number;
  minKickoff?: string;   // optional 'YYYY-MM-DD HH:MM:SS' (UTC) — e.g. hide FA Cup rounds before Jan 2027
  emptyText?: string;
};

type Row = {
  slug: string | null;
  home_team: string;
  away_team: string;
  kickoff: string | null;
  status: string | null;
};

// DB stores kickoff as UTC 'YYYY-MM-DD HH:MM:SS'
function stamp(d: Date) {
  return d.toISOString().replace('T', ' ').slice(0, 19);
}

function formatKickoff(kickoff: string | null) {
  if (!kickoff) return '';
  const iso = kickoff.endsWith('Z') ? kickoff : kickoff.replace(' ', 'T') + 'Z';
  const d = new Date(iso);
  if (isNaN(d.getTime())) return '';
  return (
    d.toLocaleString('en-GB', {
      weekday: 'short',
      day: 'numeric',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
      timeZone: 'UTC',
    }) + ' UTC'
  );
}

export default async function UpcomingFixtures({
  competition,
  title = 'Upcoming fixtures',
  limit = 8,
  minKickoff,
  emptyText = 'New fixtures are added every week. Check back soon.',
}: Props) {
  // Re-fetch at most every 5 minutes so hub pages never show stale fixtures.
  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    {
      global: {
        fetch: (input: any, init?: any) => fetch(input, { ...init, next: { revalidate: 300 } }),
      },
    }
  );

  const recent = stamp(new Date(Date.now() - 3 * 3600 * 1000));
  const from = minKickoff && minKickoff > recent ? minKickoff : recent;

  const { data } = await supabase
    .from('matches')
    .select('slug, home_team, away_team, kickoff, status')
    .eq('competition', competition)
    .in('status', ['upcoming', 'live'])
    .not('slug', 'is', null)
    .gte('kickoff', from)
    .order('kickoff', { ascending: true })
    .limit(limit);

  const matches = (data || []) as Row[];

  return (
    <section
      style={{
        backgroundColor: '#0D2B14',
        border: '1px solid #1A7A4A',
        borderRadius: '14px',
        padding: '20px',
        margin: '0 0 24px 0',
      }}
    >
      <h2 style={{ fontFamily: 'Georgia, serif', fontSize: '20px', margin: '0 0 4px 0', color: 'white' }}>{title}</h2>
      <p style={{ color: '#6B7280', fontSize: '12px', margin: '0 0 16px 0' }}>
        Free. Predictions lock at kickoff. No betting.
      </p>

      {matches.length === 0 ? (
        <p style={{ color: '#9CA3AF', fontSize: '14px', margin: 0 }}>{emptyText}</p>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          {matches.map((m) => (
            <Link
              key={m.slug}
              href={`/matches/${m.slug}`}
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: '12px',
                padding: '12px 14px',
                backgroundColor: '#071A09',
                border: '1px solid #1A3A1A',
                borderRadius: '10px',
                textDecoration: 'none',
              }}
            >
              <span style={{ minWidth: 0 }}>
                <span style={{ display: 'block', fontSize: '14px', fontWeight: 'bold', color: 'white' }}>
                  {m.home_team} vs {m.away_team}
                </span>
                <span style={{ display: 'block', fontSize: '11px', color: m.status === 'live' ? '#EF4444' : '#6B7280', marginTop: '2px' }}>
                  {m.status === 'live' ? 'LIVE NOW' : formatKickoff(m.kickoff)}
                </span>
              </span>
              <span
                style={{
                  backgroundColor: '#2E9E5E',
                  color: 'white',
                  padding: '7px 12px',
                  borderRadius: '8px',
                  fontSize: '12px',
                  fontWeight: 'bold',
                  whiteSpace: 'nowrap',
                  flexShrink: 0,
                }}
              >
                Predict →
              </span>
            </Link>
          ))}
        </div>
      )}
    </section>
  );
}
