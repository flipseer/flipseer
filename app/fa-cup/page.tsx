import type { Metadata } from 'next'
import { createClient } from '@supabase/supabase-js'
import LeagueLinks from '../../components/LeagueLinks'

export const metadata: Metadata = {
  title: 'FA Cup Predictions 2026/27 | FA Cup Match Predictions | Flipseer',
  description: 'Predict every FA Cup 2026/27 match before kickoff, from the Third Round to the Final. Build a permanent Football Reputation. Free forever. No betting.',
  keywords: 'FA Cup predictions, FA Cup 2026/27 predictions, FA Cup third round predictions, FA Cup match predictions',
  alternates: { canonical: 'https://flipseer.com/fa-cup' },
  openGraph: {
    title: 'FA Cup Predictions 2026/27 | Flipseer',
    description: 'Predict every FA Cup match before kickoff. Build your permanent Football Reputation.',
    url: 'https://flipseer.com/fa-cup',
    images: [{ url: 'https://flipseer.com/og-image.png', width: 1200, height: 630 }],
  },
}

export const revalidate = 300

// Rounds before the Third Round (Jan 2027) were never open for predictions (their match pages are noindex),
// so keep them off the hub too.
const THIRD_ROUND_START_MS = Date.parse('2027-01-01T00:00:00Z')

// A match stays in "upcoming" until this long after kickoff (covers live games).
// Anything older whose status never flipped to 'completed' is treated as stale and hidden.
const STALE_AFTER_MS = 3 * 60 * 60 * 1000

function kickoffMs(kickoff: string) {
  const utc = kickoff.endsWith('Z') ? kickoff : kickoff.replace(' ', 'T') + 'Z'
  return new Date(utc).getTime()
}

async function getMatches() {
  try {
    const supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!
    )
    const [upcoming, recent] = await Promise.all([
      supabase
        .from('matches')
        .select('id, home_team, away_team, kickoff, slug, round')
        .eq('competition', 'FA Cup 2026/27')
        .in('status', ['upcoming', 'live'])
        .order('kickoff', { ascending: true })
        // Fetch extra: stale rows (never marked completed) are filtered out below
        .limit(60),
      supabase
        .from('matches')
        .select('id, home_team, away_team, kickoff, slug, home_score, away_score, round')
        .eq('competition', 'FA Cup 2026/27')
        .eq('status', 'completed')
        .not('slug', 'is', null)
        .order('kickoff', { ascending: false })
        .limit(20),
    ])

    const cutoff = Date.now() - STALE_AFTER_MS
    const upcomingFresh = (upcoming.data || [])
      .filter((m: any) => {
        const t = kickoffMs(m.kickoff)
        return isNaN(t) ? true : t >= cutoff && t >= THIRD_ROUND_START_MS
      })
      .slice(0, 10)

    const recentFresh = (recent.data || []).filter((m: any) => {
      const t = kickoffMs(m.kickoff)
      return isNaN(t) ? true : t >= THIRD_ROUND_START_MS
    })
    return { upcoming: upcomingFresh, recent: recentFresh }
  } catch { return { upcoming: [], recent: [] } }
}

function formatDate(kickoff: string) {
  const utc = kickoff.endsWith('Z') ? kickoff : kickoff.replace(' ', 'T') + 'Z'
  return new Date(utc).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', timeZone: 'UTC' })
}

const FA_CUP_FACTS = [
  { icon: '🏆', label: 'Competition', value: 'The Football Association Challenge Cup' },
  { icon: '📅', label: 'Format', value: 'Single-leg knockout ties' },
  { icon: '⚽', label: 'Starts', value: 'Third Round, Jan 2027' },
  { icon: '🏴󠁧󠁢󠁥󠁮󠁧󠁿', label: 'Country', value: 'England' },
  { icon: '🏟️', label: 'Final', value: 'May 2027' },
  { icon: '🆓', label: 'Cost', value: 'Free forever' },
]

export default async function FACupPage() {
  const { upcoming, recent } = await getMatches()

  return (
    <main style={{ backgroundColor: '#0D1F0F', minHeight: '100vh', fontFamily: 'Arial, sans-serif', color: 'white', paddingBottom: '80px' }}>

      {/* HEADER */}
      <div style={{ background: 'linear-gradient(180deg, #1A0A0A 0%, #0D1F0F 100%)', padding: '48px 20px 40px', borderBottom: '1px solid #3B1212', textAlign: 'center' }}>
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', backgroundColor: 'rgba(220,38,38,0.1)', border: '1px solid #DC2626', borderRadius: '999px', padding: '6px 18px', marginBottom: '24px' }}>
          <span style={{ width: '7px', height: '7px', borderRadius: '50%', backgroundColor: '#DC2626', display: 'inline-block' }} />
          <span style={{ fontSize: '12px', color: '#DC2626', fontWeight: 'bold', letterSpacing: '2px' }}>🏆 FA CUP 2026/27</span>
        </div>
        <div style={{ fontSize: '56px', marginBottom: '12px' }}>🏆</div>
        <h1 style={{ fontFamily: 'Georgia, serif', fontSize: 'clamp(28px,6vw,48px)', marginBottom: '10px', lineHeight: 1.1 }}>
          FA Cup<br /><span style={{ color: '#DC2626' }}>2026/27</span>
        </h1>
        <p style={{ color: '#6B7280', fontSize: '15px', maxWidth: '480px', margin: '0 auto 24px', lineHeight: 1.6 }}>
          The world's oldest club cup. Predict every tie from the Third Round to the Final — giant-killings included. Your record carries over from EPL.
        </p>
        <div style={{ display: 'flex', gap: '12px', justifyContent: 'center', flexWrap: 'wrap' }}>
          <a href="/predict?league=fa-cup" style={{ backgroundColor: '#DC2626', color: 'white', padding: '12px 28px', borderRadius: '10px', textDecoration: 'none', fontSize: '14px', fontWeight: 700 }}>
            🏆 Predict FA Cup Free →
          </a>
          <a href="/groups" style={{ backgroundColor: 'transparent', color: '#9CA3AF', border: '1px solid #4B1D1D', padding: '12px 28px', borderRadius: '10px', textDecoration: 'none', fontSize: '14px' }}>
            🏆 Create a League
          </a>
        </div>
      </div>

      <div style={{ maxWidth: '800px', margin: '0 auto', padding: '32px 20px 0' }}>

        {/* UPCOMING MATCHES */}
        {upcoming.length > 0 ? (
          <div style={{ marginBottom: '32px' }}>
            <p style={{ fontSize: '11px', color: '#DC2626', fontWeight: 'bold', letterSpacing: '3px', marginBottom: '16px' }}>UPCOMING FA CUP FIXTURES</p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginBottom: '16px' }}>
              {upcoming.map((match: any) => (
                <a key={match.id}
                  href={match.slug ? `/matches/${match.slug}` : '/predict?league=fa-cup'}
                  style={{ backgroundColor: '#0D2B14', border: '1px solid #4B1D1D', borderRadius: '10px', padding: '12px 16px', display: 'flex', alignItems: 'center', gap: '12px', textDecoration: 'none' }}>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: '13px', fontWeight: 'bold', color: 'white', marginBottom: '2px' }}>
                      {match.home_team} vs {match.away_team}
                    </div>
                    <div style={{ fontSize: '11px', color: '#6B7280' }}>{formatDate(match.kickoff)} UTC{match.round ? ` · ${match.round}` : ''}</div>
                  </div>
                  <span style={{ backgroundColor: '#DC2626', color: 'white', padding: '5px 12px', borderRadius: '6px', fontSize: '11px', fontWeight: 'bold', whiteSpace: 'nowrap' }}>
                    Predict →
                  </span>
                </a>
              ))}
            </div>
            <div style={{ textAlign: 'center' }}>
              <a href="/predict?league=fa-cup" style={{ fontSize: '13px', color: '#DC2626', fontWeight: 'bold', textDecoration: 'none' }}>View all open fixtures →</a>
            </div>
          </div>
        ) : (
          <div style={{ marginBottom: '32px', backgroundColor: '#0D2B14', border: '1px solid #4B1D1D', borderRadius: '10px', padding: '20px', textAlign: 'center' }}>
            <p style={{ fontSize: '11px', color: '#DC2626', fontWeight: 'bold', letterSpacing: '3px', margin: '0 0 8px 0' }}>UPCOMING FA CUP FIXTURES</p>
            <p style={{ color: '#9CA3AF', fontSize: '14px', margin: '0 0 12px 0' }}>The next matchday isn't open for predictions yet. Check back soon, or predict other competitions now.</p>
            <a href="/predict?league=fa-cup" style={{ fontSize: '13px', color: '#DC2626', fontWeight: 'bold', textDecoration: 'none' }}>See open matches →</a>
          </div>
        )}

        {/* RECENT RESULTS */}
        {recent.length > 0 && (
          <div style={{ marginBottom: '32px' }}>
            <p style={{ fontSize: '11px', color: '#DC2626', fontWeight: 'bold', letterSpacing: '3px', marginBottom: '16px' }}>RECENT FA CUP RESULTS</p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {recent.map((match: any) => (
                <a key={match.id}
                  href={`/matches/${match.slug}`}
                  style={{ backgroundColor: '#0D2B14', border: '1px solid #4B1D1D', borderRadius: '10px', padding: '12px 16px', display: 'flex', alignItems: 'center', gap: '12px', textDecoration: 'none' }}>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: '13px', fontWeight: 'bold', color: 'white', marginBottom: '2px' }}>
                      {match.home_team} vs {match.away_team}
                    </div>
                    <div style={{ fontSize: '11px', color: '#6B7280' }}>{formatDate(match.kickoff)} UTC</div>
                  </div>
                  {match.home_score !== null && (
                    <span style={{ fontSize: '15px', fontWeight: 800, color: '#9CA3AF', minWidth: '40px', textAlign: 'center' }}>
                      {match.home_score}–{match.away_score}
                    </span>
                  )}
                  <span style={{ fontSize: '11px', backgroundColor: '#1A3A1A', color: '#6B7280', padding: '3px 10px', borderRadius: '999px', fontWeight: 600 }}>View →</span>
                </a>
              ))}
            </div>
          </div>
        )}

        {/* CTA */}
        <div style={{ background: 'linear-gradient(135deg, #2A0B0B 0%, #0D2B14 100%)', border: '2px solid #DC2626', borderRadius: '16px', padding: '32px 24px', textAlign: 'center', marginBottom: '32px', boxShadow: '0 0 40px rgba(220,38,38,0.15)' }}>
          <div style={{ fontSize: '11px', color: '#DC2626', fontWeight: 'bold', letterSpacing: '3px', marginBottom: '12px' }}>ONE PERMANENT RECORD</div>
          <h2 style={{ fontFamily: 'Georgia, serif', fontSize: 'clamp(20px,4vw,28px)', marginBottom: '12px' }}>
            EPL → FA Cup → UCL.<br />
            <span style={{ color: '#DC2626' }}>Your reputation never resets.</span>
          </h2>
          <p style={{ color: '#9CA3AF', fontSize: '14px', lineHeight: 1.7, marginBottom: '24px' }}>
            Every correct call in the FA Cup builds on your EPL record. One profile. Every competition. Forever.
          </p>
          <a href="/predict?league=fa-cup" style={{ display: 'inline-block', backgroundColor: '#DC2626', color: 'white', padding: '14px 36px', borderRadius: '10px', textDecoration: 'none', fontSize: '15px', fontWeight: 'bold', boxShadow: '0 0 24px rgba(220,38,38,0.3)' }}>
            🏆 Predict FA Cup Free →
          </a>
          <p style={{ fontSize: '11px', color: '#6B7280', marginTop: '10px' }}>Free forever · No betting · No card required</p>
        </div>

        {/* KEY FACTS */}
        <div style={{ marginBottom: '32px' }}>
          <p style={{ fontSize: '11px', color: '#DC2626', fontWeight: 'bold', letterSpacing: '3px', marginBottom: '16px' }}>COMPETITION FACTS</p>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '10px' }}>
            {FA_CUP_FACTS.map(({ icon, label, value }) => (
              <div key={label} style={{ backgroundColor: '#0D2B14', border: '1px solid #4B1D1D', borderRadius: '10px', padding: '14px 16px', display: 'flex', alignItems: 'center', gap: '12px' }}>
                <span style={{ fontSize: '20px' }}>{icon}</span>
                <div>
                  <div style={{ fontSize: '10px', color: '#6B7280', marginBottom: '2px' }}>{label}</div>
                  <div style={{ fontSize: '13px', fontWeight: 'bold', color: 'white' }}>{value}</div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* OTHER LEAGUES */}
        <LeagueLinks current="/fa-cup" />

        {/* INTERNAL LINKS */}
        <div style={{ display: 'flex', gap: '12px', justifyContent: 'center', flexWrap: 'wrap', marginTop: '24px' }}>
          {[
            { href: '/nations', label: '🌍 Nation Battle' },
            { href: '/leaderboard', label: '🏆 Leaderboard' },
            { href: '/groups', label: '👥 Private Leagues' },
            { href: '/faq', label: '❓ FAQ' },
          ].map(({ href, label }) => (
            <a key={href} href={href} style={{ backgroundColor: '#0D2B14', border: '1px solid #4B1D1D', color: '#9CA3AF', padding: '10px 20px', borderRadius: '8px', textDecoration: 'none', fontSize: '13px' }}>
              {label}
            </a>
          ))}
        </div>
      </div>
    </main>
  )
}
