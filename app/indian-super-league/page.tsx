import type { Metadata } from 'next'
import { createClient } from '@supabase/supabase-js'
import LeagueLinks from '../../components/LeagueLinks'

export const metadata: Metadata = {
  title: 'Indian Super League Predictions 2026/27 | ISL Match Predictions | Flipseer',
  description: 'Free ISL predictions: pick every Indian Super League 2026/27 match before kickoff. Build a permanent football reputation and represent India. No betting, free forever.',
  keywords: 'ISL predictions, Indian Super League predictions 2026/27, ISL match predictions, India football prediction, ISL 2026',
  alternates: { canonical: 'https://flipseer.com/indian-super-league' },
  openGraph: {
    title: 'Indian Super League Predictions 2026/27 | Flipseer',
    description: 'Predict every ISL match before kickoff. Build your permanent football reputation. Free forever.',
    url: 'https://flipseer.com/indian-super-league',
    images: [{ url: 'https://flipseer.com/og-image.png', width: 1200, height: 630 }],
  },
}

export const revalidate = 300

// Hide matches that kicked off long ago but never flipped to 'completed'.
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
        .eq('competition', 'ISL 2026/27')
        .in('status', ['upcoming', 'live'])
        .order('kickoff', { ascending: true })
        .limit(30),
      supabase
        .from('matches')
        .select('id, home_team, away_team, home_score, away_score, kickoff, slug')
        .eq('competition', 'ISL 2026/27')
        .eq('status', 'completed')
        .not('slug', 'is', null)
        .not('home_score', 'is', null)
        .order('kickoff', { ascending: false })
        .limit(20),
    ])
    const cutoff = Date.now() - STALE_AFTER_MS
    const upcomingFresh = (upcoming.data || [])
      .filter((m: any) => {
        const t = kickoffMs(m.kickoff)
        return isNaN(t) ? true : t >= cutoff
      })
      .slice(0, 10)
    return { upcoming: upcomingFresh, recent: recent.data || [] }
  } catch { return { upcoming: [], recent: [] } }
}

function formatDate(kickoff: string) {
  const utc = kickoff.endsWith('Z') ? kickoff : kickoff.replace(' ', 'T') + 'Z'
  return new Date(utc).toLocaleDateString('en-GB', {
    weekday: 'short', day: 'numeric', month: 'short',
    hour: '2-digit', minute: '2-digit', timeZone: 'UTC'
  })
}

const SAFFRON = '#FF9933'

export default async function IndianSuperLeaguePage() {
  const { upcoming, recent } = await getMatches()

  return (
    <main style={{ backgroundColor: '#0D1F0F', minHeight: '100vh', fontFamily: 'Arial, sans-serif', color: 'white', paddingBottom: '60px' }}>

      {/* HERO */}
      <div style={{ background: 'linear-gradient(180deg, #1F1204 0%, #0D1F0F 100%)', padding: '48px 20px 32px', textAlign: 'center', borderBottom: '1px solid #1A3A1A' }}>
        <div style={{ fontSize: '56px', marginBottom: '12px' }}>🇮🇳</div>
        <h1 style={{ fontFamily: 'Georgia, serif', fontSize: 'clamp(24px,5vw,40px)', marginBottom: '10px', fontWeight: 800 }}>
          Indian Super League Predictions 2026/27
        </h1>
        <p style={{ color: '#9CA3AF', fontSize: '15px', maxWidth: '540px', margin: '0 auto 16px', lineHeight: 1.7 }}>
          Free ISL predictions. Pick the winner and score of every Indian Super League match before kickoff, lock it permanently
          and build a football reputation you can be proud of. No betting, ever.
        </p>
        <div style={{ display: 'inline-block', backgroundColor: 'rgba(255,153,51,0.1)', border: '1px solid rgba(255,153,51,0.4)', borderRadius: '999px', padding: '5px 16px', marginBottom: '20px' }}>
          <span style={{ fontSize: '12px', color: SAFFRON, fontWeight: 'bold' }}>🇮🇳 ISL 2026/27 · Season live now</span>
        </div>
        <div style={{ display: 'flex', gap: '12px', justifyContent: 'center', flexWrap: 'wrap' }}>
          <a href="/predict" style={{ backgroundColor: SAFFRON, color: '#1F1204', padding: '12px 28px', borderRadius: '10px', textDecoration: 'none', fontSize: '14px', fontWeight: 700 }}>
            🇮🇳 Predict ISL Now →
          </a>
          <a href="/groups" style={{ backgroundColor: 'transparent', color: '#9CA3AF', border: '1px solid #1A3A1A', padding: '12px 28px', borderRadius: '10px', textDecoration: 'none', fontSize: '14px' }}>
            🏆 Create a League
          </a>
        </div>
      </div>

      <div style={{ maxWidth: '700px', margin: '0 auto', padding: '32px 20px' }}>

        {/* UPCOMING MATCHES */}
        <div style={{ marginBottom: '32px' }}>
          <h2 style={{ fontFamily: 'Georgia, serif', fontSize: '22px', marginBottom: '16px' }}>Upcoming ISL Matches</h2>
          {upcoming.length > 0 ? (
            <>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                {upcoming.map((match: any) => (
                  <a key={match.id}
                    href={match.slug ? `/matches/${match.slug}` : '/predict'}
                    style={{ display: 'flex', alignItems: 'center', gap: '12px', backgroundColor: '#0D2B14', border: '1px solid #1A3A1A', borderRadius: '10px', padding: '12px 16px', textDecoration: 'none' }}>
                    <div style={{ flex: 1 }}>
                      <div style={{ fontSize: '14px', fontWeight: 600, color: 'white', marginBottom: '2px' }}>
                        {match.home_team} vs {match.away_team}
                      </div>
                      <div style={{ fontSize: '11px', color: '#6B7280' }}>{formatDate(match.kickoff)} UTC</div>
                    </div>
                    <span style={{ fontSize: '11px', backgroundColor: 'rgba(255,153,51,0.12)', color: SAFFRON, padding: '3px 10px', borderRadius: '999px', fontWeight: 700, border: '1px solid rgba(255,153,51,0.4)', flexShrink: 0 }}>
                      Predict →
                    </span>
                  </a>
                ))}
              </div>
              <div style={{ marginTop: '12px', textAlign: 'center' }}>
                <a href="/predict" style={{ fontSize: '13px', color: SAFFRON, textDecoration: 'none', fontWeight: 'bold' }}>
                  View all ISL matches →
                </a>
              </div>
            </>
          ) : (
            <p style={{ fontSize: '14px', color: '#9CA3AF', lineHeight: 1.7 }}>
              The next ISL matchday isn&apos;t open for predictions yet. New fixtures are added every week. Check back soon.
            </p>
          )}
        </div>

        {/* RECENT RESULTS */}
        {recent.length > 0 && (
          <div style={{ marginBottom: '32px' }}>
            <h2 style={{ fontFamily: 'Georgia, serif', fontSize: '22px', marginBottom: '16px' }}>Recent ISL Results</h2>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {recent.map((match: any) => {
                const homeWon = match.home_score > match.away_score
                const awayWon = match.away_score > match.home_score
                return (
                  <a key={match.id}
                    href={`/matches/${match.slug}`}
                    style={{ display: 'flex', alignItems: 'center', gap: '12px', backgroundColor: '#0D2B14', border: '1px solid #1A3A1A', borderRadius: '10px', padding: '12px 16px', textDecoration: 'none' }}>
                    <div style={{ flex: 1, display: 'flex', alignItems: 'center', gap: '10px' }}>
                      <span style={{ fontSize: '13px', fontWeight: homeWon ? 700 : 400, color: homeWon ? 'white' : '#6B7280', flex: 1, textAlign: 'right' }}>{match.home_team}</span>
                      <span style={{ fontSize: '16px', fontWeight: 700, color: SAFFRON, minWidth: '50px', textAlign: 'center' }}>{match.home_score}–{match.away_score}</span>
                      <span style={{ fontSize: '13px', fontWeight: awayWon ? 700 : 400, color: awayWon ? 'white' : '#6B7280', flex: 1 }}>{match.away_team}</span>
                    </div>
                    <span style={{ fontSize: '11px', backgroundColor: '#1A3A1A', color: '#6B7280', padding: '3px 10px', borderRadius: '999px', fontWeight: 600, flexShrink: 0 }}>View →</span>
                  </a>
                )
              })}
            </div>
          </div>
        )}

        {/* HOW IT WORKS */}
        <div style={{ marginBottom: '32px' }}>
          <h2 style={{ fontFamily: 'Georgia, serif', fontSize: '22px', marginBottom: '16px' }}>How ISL Predictions Work on Flipseer</h2>
          {[
            { n: '1', title: 'Predict before kickoff', desc: 'Pick the match outcome and score for every ISL match. Set your confidence from 1% to 100%.' },
            { n: '2', title: 'Your call locks at kickoff', desc: 'Once the match starts your prediction is locked permanently. No edits, no deletions. An honest record, forever.' },
            { n: '3', title: 'Earn REP points', desc: 'Correct calls earn REP points that build your permanent Football Reputation, and count for India in the Nation Battle.' },
            { n: '4', title: 'Compete with friends', desc: 'Create a private league for your WhatsApp group and compete on the same ISL matches.' },
          ].map(({ n, title, desc }) => (
            <div key={n} style={{ display: 'flex', gap: '14px', marginBottom: '16px', alignItems: 'flex-start' }}>
              <div style={{ width: '28px', height: '28px', backgroundColor: '#4C1D95', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '12px', fontWeight: 700, color: '#C4B5FD', flexShrink: 0 }}>{n}</div>
              <div>
                <div style={{ fontSize: '14px', fontWeight: 700, marginBottom: '3px' }}>{title}</div>
                <div style={{ fontSize: '13px', color: '#6B7280', lineHeight: 1.6 }}>{desc}</div>
              </div>
            </div>
          ))}
        </div>

        {/* FAQ */}
        <div style={{ marginBottom: '32px' }}>
          <h2 style={{ fontFamily: 'Georgia, serif', fontSize: '22px', marginBottom: '16px' }}>Indian Super League Predictions: FAQ</h2>
          {[
            { q: 'How do I predict ISL matches?', a: 'Open any ISL match above, pick the outcome and your score, and set your confidence. It takes a few seconds per match.' },
            { q: 'When do my ISL predictions lock?', a: 'At kickoff. Once a match starts, your prediction is locked permanently, so your record is an honest one.' },
            { q: 'Is this betting?', a: 'No. Flipseer is free forever and there is no betting and no money involved. You earn reputation points for correct calls.' },
            { q: 'Can I play ISL predictions with my friends?', a: 'Yes. Create a private league, share the invite link on WhatsApp, and compete on the same ISL matches.' },
          ].map(({ q, a }) => (
            <div key={q} style={{ marginBottom: '16px' }}>
              <h3 style={{ fontSize: '15px', fontWeight: 700, margin: '0 0 4px' }}>{q}</h3>
              <p style={{ fontSize: '13px', color: '#9CA3AF', lineHeight: 1.7, margin: 0 }}>{a}</p>
            </div>
          ))}
        </div>

        {/* OTHER LEAGUES */}
        <LeagueLinks current="/indian-super-league" />

        {/* INTERNAL LINKS */}
        <div style={{ borderTop: '1px solid #1A3A1A', paddingTop: '24px', marginTop: '24px' }}>
          <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
            {[
              { href: '/india', label: '🇮🇳 Football in India' },
              { href: '/leaderboard', label: '🏆 Leaderboard' },
              { href: '/groups', label: '👥 Private Leagues' },
              { href: '/nations', label: '🌍 Nation Battle' },
              { href: '/faq', label: '❓ FAQ' },
            ].map(({ href, label }) => (
              <a key={href} href={href} style={{ backgroundColor: '#0D2B14', border: '1px solid #1A3A1A', color: '#9CA3AF', padding: '8px 14px', borderRadius: '8px', textDecoration: 'none', fontSize: '13px' }}>
                {label}
              </a>
            ))}
          </div>
        </div>
      </div>
    </main>
  )
}
