import type { Metadata } from 'next'
import UpcomingFixtures from '../../components/UpcomingFixtures'
import LeagueLinks from '../../components/LeagueLinks'

export const revalidate = 300

export const metadata: Metadata = {
  title: 'India Football Predictions | EPL & ISL | Flipseer',
  description: 'Indian football fans predict EPL, UCL and ISL matches on Flipseer. Represent India in the global Nation Battle. Free forever. No betting.',
  alternates: { canonical: 'https://flipseer.com/india' },
  openGraph: {
    title: 'India Football Predictions | EPL & ISL | Flipseer',
    description: 'Indian football fans predict EPL, UCL and ISL matches on Flipseer. Represent India in the global Nation Battle. Free forever. No betting.',
    url: 'https://flipseer.com/india',
    images: [{ url: 'https://flipseer.com/og-image.png', width: 1200, height: 630 }],
  },
}

export default function IndiaPage() {
  const steps = [
    { num: '1', title: 'Predict', desc: 'Pick match outcomes before kickoff across the Premier League, Champions League, ISL and more.' },
    { num: '2', title: 'Lock', desc: 'Your prediction locks at kickoff. Permanent record, no edits ever.' },
    { num: '3', title: 'Earn REP', desc: 'Correct predictions earn REP points for you and for India in the Nation Battle.' },
  ]
  const competitions = [
    { flag: '🇮🇳', name: 'Indian Super League 2026/27', status: 'LIVE', href: '/indian-super-league', color: '#FF9933' },
    { flag: '🏴󠁧󠁢󠁥󠁮󠁧󠁿', name: 'Premier League 2026/27', status: 'LIVE', href: '/premier-league', color: '#8B5CF6' },
    { flag: '⭐', name: 'Champions League 2026/27', status: 'LIVE', href: '/ucl', color: '#A78BFA' },
    { flag: '🏆', name: 'FA Cup 2026/27', status: 'LIVE', href: '/fa-cup', color: '#8B5CF6' },
    { flag: '🇮🇩', name: 'Liga 1 Indonesia', status: 'LIVE', href: '/indonesia', color: '#CE1126' },
    { flag: '🇬🇭', name: 'Ghana Premier League', status: 'LIVE', href: '/ghana-premier-league', color: '#F59E0B' },
  ]
  const links = [
    { href: '/predict', label: '⚽ Predict Matches' },
    { href: '/leaderboard', label: '🏆 Leaderboard' },
    { href: '/nations', label: '🌍 Nation Battle' },
    { href: '/groups', label: '👥 Private Leagues' },
    { href: '/football-reputation', label: '📊 Football Reputation' },
    { href: '/about', label: 'About Flipseer' },
  ]
  return (
    <main style={{ backgroundColor: '#0D1F0F', minHeight: '100vh', fontFamily: 'Arial, sans-serif', color: 'white', paddingBottom: '60px' }}>
      <div style={{ background: 'linear-gradient(180deg, #0D2B14 0%, #0D1F0F 100%)', padding: '48px 20px 32px', textAlign: 'center', borderBottom: '1px solid #1A3A1A' }}>
        <div style={{ fontSize: '64px', marginBottom: '12px' }}>🇮🇳</div>
        <h1 style={{ fontFamily: 'Georgia, serif', fontSize: 'clamp(28px,6vw,44px)', marginBottom: '10px', fontWeight: 800 }}>
          India Football Predictions
        </h1>
        <p style={{ color: '#9CA3AF', fontSize: '15px', maxWidth: '480px', margin: '0 auto 24px', lineHeight: 1.7 }}>
          Indian forecasters on Flipseer predict Indian Super League and Premier League matches, building a permanent Football Reputation and representing India in the global Nation Battle. ISL 2026/27 is live now.
        </p>
        <div style={{ display: 'flex', gap: '12px', justifyContent: 'center', flexWrap: 'wrap' }}>
          <a href="/indian-super-league" style={{ backgroundColor: '#FF9933', color: 'white', padding: '12px 28px', borderRadius: '10px', textDecoration: 'none', fontSize: '14px', fontWeight: 700 }}>
            ⚽ Predict ISL matches →
          </a>
          <a href="/leaderboard" style={{ backgroundColor: 'transparent', color: '#9CA3AF', border: '1px solid #1A3A1A', padding: '12px 28px', borderRadius: '10px', textDecoration: 'none', fontSize: '14px' }}>
            🏆 View Leaderboard
          </a>
        </div>
      </div>
      <div style={{ maxWidth: '700px', margin: '0 auto', padding: '32px 20px' }}>
        <UpcomingFixtures competition="ISL 2026/27" title="Next ISL fixtures" limit={5} emptyText="New ISL fixtures are added as they are confirmed." />
        <div style={{ marginBottom: '32px', marginTop: '32px' }}>
          <h2 style={{ fontFamily: 'Georgia, serif', fontSize: '24px', marginBottom: '16px' }}>How it works</h2>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '12px' }}>
            {steps.map(({ num, title, desc }) => (
              <div key={num} style={{ backgroundColor: '#0D2B14', border: '1px solid #2D1B69', borderRadius: '12px', padding: '16px' }}>
                <div style={{ fontSize: '9px', color: '#8B5CF6', fontWeight: 700, letterSpacing: '2px', marginBottom: '6px' }}>STEP {num}</div>
                <div style={{ fontSize: '15px', fontWeight: 700, marginBottom: '6px' }}>{title}</div>
                <div style={{ fontSize: '12px', color: '#8895A3', lineHeight: 1.6 }}>{desc}</div>
              </div>
            ))}
          </div>
        </div>
        <div style={{ marginBottom: '32px' }}>
          <h2 style={{ fontFamily: 'Georgia, serif', fontSize: '24px', marginBottom: '16px' }}>Live competitions</h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {competitions.map((comp) => (
              <a key={comp.name} href={comp.href} style={{ display: 'flex', alignItems: 'center', gap: '12px', backgroundColor: '#0D2B14', border: '1px solid #1A3A1A', borderRadius: '10px', padding: '12px 16px', textDecoration: 'none' }}>
                <span style={{ fontSize: '20px' }}>{comp.flag}</span>
                <span style={{ fontSize: '14px', fontWeight: 600, color: 'white', flex: 1 }}>{comp.name}</span>
                <span style={{ fontSize: '10px', backgroundColor: comp.color, color: 'white', padding: '2px 8px', borderRadius: '999px', fontWeight: 700 }}>{comp.status}</span>
              </a>
            ))}
          </div>
        </div>
        <div style={{ borderTop: '1px solid #1A3A1A', paddingTop: '24px' }}>
          <h2 style={{ fontFamily: 'Georgia, serif', fontSize: '20px', marginBottom: '14px' }}>Explore Flipseer</h2>
          <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
            {links.map(({ href, label }) => (
              <a key={href} href={href} style={{ backgroundColor: '#0D2B14', border: '1px solid #1A3A1A', color: '#9CA3AF', padding: '8px 16px', borderRadius: '8px', textDecoration: 'none', fontSize: '13px' }}>
                {label}
              </a>
            ))}
          </div>
        </div>
        <LeagueLinks current="/india" />
      </div>
    </main>
  )
}
