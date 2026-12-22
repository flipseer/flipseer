import { ImageResponse } from '@vercel/og';

export const runtime = 'edge';

// PostgREST helper (edge-safe, no supabase-js needed)
async function rest(path: string) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY!;
  try {
    const res = await fetch(`${url}/rest/v1/${path}`, {
      headers: { apikey: key, Authorization: `Bearer ${key}` },
      cache: 'no-store',
    });
    if (!res.ok) return null;
    return await res.json();
  } catch (_) {
    return null;
  }
}

// Fetch a team logo and inline it as a data URI so a slow/broken logo can never break the image
async function logoData(url?: string | null): Promise<string | null> {
  if (!url) return null;
  try {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 2500);
    const res = await fetch(url, { signal: ctrl.signal });
    clearTimeout(timer);
    if (!res.ok) return null;
    const type = (res.headers.get('content-type') || '').split(';')[0];
    if (!/^image\/(png|jpeg|jpg|gif)$/.test(type)) return null;
    const bytes = new Uint8Array(await res.arrayBuffer());
    if (bytes.length > 400000) return null;
    let bin = '';
    for (let i = 0; i < bytes.length; i += 0x8000) {
      bin += String.fromCharCode.apply(null, Array.from(bytes.subarray(i, i + 0x8000)) as any);
    }
    return `data:${type};base64,${btoa(bin)}`;
  } catch (_) {
    return null;
  }
}

function fallbackRedirect() {
  return Response.redirect('https://flipseer.com/og-image.png', 302);
}

function TeamBlock({ name, logo }: { name: string; logo: string | null }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', width: 360 }}>
      {logo ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={logo} width={100} height={100} style={{ objectFit: 'contain' }} />
      ) : (
        <div
          style={{
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            width: 100, height: 100, borderRadius: 50,
            backgroundColor: '#071A09', border: '3px solid #1A7A4A',
            fontSize: 52, fontWeight: 700, color: '#2E9E5E',
          }}
        >
          {name.slice(0, 1).toUpperCase()}
        </div>
      )}
      <div
        style={{
          display: 'flex', justifyContent: 'center', textAlign: 'center',
          marginTop: 12, fontSize: 36, fontWeight: 700, lineHeight: 1.15, maxWidth: 340,
        }}
      >
        {name}
      </div>
    </div>
  );
}

export async function GET(req: Request) {
  const slug = new URL(req.url).searchParams.get('slug') || '';
  if (!/^[a-z0-9][a-z0-9-]{0,120}$/.test(slug)) return fallbackRedirect();

  const rows = await rest(
    `matches?slug=eq.${encodeURIComponent(slug)}&select=id,home_team,away_team,home_team_logo,away_team_logo,competition,kickoff,status,home_score,away_score&limit=1`
  );
  const match = rows?.[0];
  if (!match) return fallbackRedirect();

  const preds: { predicted_outcome: string }[] =
    (await rest(`predictions?match_id=eq.${match.id}&select=predicted_outcome`)) || [];

  let homeN = 0, drawN = 0, awayN = 0;
  preds.forEach((p) => {
    if (p.predicted_outcome === 'home') homeN++;
    else if (p.predicted_outcome === 'draw') drawN++;
    else if (p.predicted_outcome === 'away') awayN++;
  });
  const total = homeN + drawN + awayN;
  const pct = (n: number) => (total > 0 ? Math.round((n / total) * 100) : 0);
  const hp = pct(homeN), ap = pct(awayN);

  const [homeLogo, awayLogo] = await Promise.all([
    logoData(match.home_team_logo),
    logoData(match.away_team_logo),
  ]);

  const status: string = match.status || 'upcoming';
  const isCompleted = status === 'completed' || status === 'finished';
  const isLive = status === 'live' || status === 'locked';
  const comp = String(match.competition || 'Football').replace(/ 202\d\/\d\d$/, '');

  let kickoffText = '';
  if (match.kickoff) {
    const iso = match.kickoff.endsWith('Z') ? match.kickoff : match.kickoff.replace(' ', 'T') + 'Z';
    const d = new Date(iso);
    if (!isNaN(d.getTime())) {
      kickoffText =
        d.toLocaleString('en-GB', {
          weekday: 'short', day: 'numeric', month: 'short',
          hour: '2-digit', minute: '2-digit', hour12: false, timeZone: 'UTC',
        }) + ' UTC';
    }
  }

  const showScore = isCompleted || isLive;
  const headline = isCompleted
    ? 'Full time'
    : isLive
    ? 'Live now'
    : kickoffText
    ? `Kicks off ${kickoffText}`
    : 'Upcoming match';
  const headlineColor = isLive ? '#EF4444' : '#D1FAE5';

  const segments = [
    { n: homeN, color: '#2E9E5E' },
    { n: drawN, color: '#6B7280' },
    { n: awayN, color: '#3B82F6' },
  ].filter((s) => s.n > 0);

  return new ImageResponse(
    (
      <div
        style={{
          width: '1200px',
          height: '630px',
          boxSizing: 'border-box',
          display: 'flex',
          flexDirection: 'column',
          backgroundColor: '#0D1F0F',
          backgroundImage: 'radial-gradient(circle at 50% 0%, rgba(46,158,94,0.20) 0%, rgba(13,31,15,0) 60%)',
          color: 'white',
          fontFamily: 'Arial, sans-serif',
          padding: '44px 64px',
        }}
      >
        {/* Top bar */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
            <div style={{ display: 'flex', fontSize: '44px' }}>⚽</div>
            <div style={{ display: 'flex', fontSize: '38px', fontWeight: 700, color: '#2E9E5E', letterSpacing: '2px' }}>
              FLIPSEER
            </div>
          </div>
          <div
            style={{
              display: 'flex', fontSize: '20px', color: '#6B7280', letterSpacing: '4px',
              fontWeight: 700, border: '1px solid #1A7A4A', borderRadius: '999px', padding: '8px 20px',
            }}
          >
            {comp.toUpperCase()}
          </div>
        </div>

        {/* Headline */}
        <div style={{ display: 'flex', fontSize: '28px', color: headlineColor, marginTop: '26px', fontWeight: 700 }}>
          {headline}
        </div>

        {/* Match card */}
        <div
          style={{
            display: 'flex', flexDirection: 'column', justifyContent: 'center',
            backgroundColor: '#0D2B14', border: '2px solid #1A7A4A', borderRadius: '24px',
            padding: '24px 40px', marginTop: '16px', flex: 1,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%' }}>
            <TeamBlock name={match.home_team} logo={homeLogo} />
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', width: 260 }}>
              <div
                style={{
                  display: 'flex', fontSize: showScore ? 84 : 56, fontWeight: 700,
                  color: showScore ? '#2E9E5E' : '#4B5563',
                }}
              >
                {showScore ? `${match.home_score ?? 0} - ${match.away_score ?? 0}` : 'VS'}
              </div>
            </div>
            <TeamBlock name={match.away_team} logo={awayLogo} />
          </div>

          {/* Community */}
          <div style={{ display: 'flex', flexDirection: 'column', width: '100%', marginTop: 22 }}>
            {total > 0 ? (
              <div style={{ display: 'flex', flexDirection: 'column', width: '100%' }}>
                <div
                  style={{
                    display: 'flex', width: '100%', height: 18, borderRadius: 9,
                    overflow: 'hidden', backgroundColor: '#1A3A1A',
                  }}
                >
                  {segments.map((s, i) => (
                    <div key={i} style={{ display: 'flex', height: 18, backgroundColor: s.color, flex: s.n }} />
                  ))}
                </div>
                <div
                  style={{
                    display: 'flex', justifyContent: 'space-between', marginTop: 10,
                    fontSize: 24, fontWeight: 700,
                  }}
                >
                  <div style={{ display: 'flex', color: '#2E9E5E' }}>{`${match.home_team} ${hp}%`}</div>
                  <div style={{ display: 'flex', color: '#9CA3AF' }}>{`${total} forecaster${total !== 1 ? 's' : ''}`}</div>
                  <div style={{ display: 'flex', color: '#3B82F6' }}>{`${match.away_team} ${ap}%`}</div>
                </div>
              </div>
            ) : (
              <div style={{ display: 'flex', justifyContent: 'center', fontSize: 26, color: '#9CA3AF' }}>
                {isCompleted ? 'Predict the next match and build your record' : showScore ? 'Predictions are locked' : 'No predictions yet - be the first to call it'}
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '20px' }}>
          <div style={{ display: 'flex', fontSize: '22px', color: '#6EE7B7' }}>
            🔒 Locks at kickoff · No betting · Pure football intelligence
          </div>
          <div style={{ display: 'flex', fontSize: '28px', fontWeight: 700, color: 'white' }}>flipseer.com</div>
        </div>
      </div>
    ),
    {
      width: 1200,
      height: 630,
      headers: {
        'Cache-Control': 'public, max-age=300, s-maxage=300, stale-while-revalidate=3600',
      },
    }
  );
}
