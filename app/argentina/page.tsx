import type { Metadata } from 'next'
import LeagueLinks from '../../components/LeagueLinks'

export const metadata: Metadata = {
  title: 'Argentina Football Predictions | EPL & UCL | Flipseer',
  description: 'Argentine football fans predict Premier League and Champions League matches on Flipseer. Represent Argentina in the global Nation Battle. Free forever. No betting.',
  alternates: { canonical: 'https://flipseer.com/argentina' },
  openGraph: {
    title: 'Argentina Football Predictions | EPL & UCL | Flipseer',
    description: 'Argentine football fans predict Premier League and Champions League matches on Flipseer. Represent Argentina in the global Nation Battle. Free forever. No betting.',
    url: 'https://flipseer.com/argentina',
    images: [{ url: 'https://flipseer.com/og-image.png', width: 1200, height: 630 }],
  },
}

export default function ArgentinaPage() {
  const steps = [
    { num: '1', title: 'Predict', desc: 'Pick match outcomes before kickoff across the Premier League, Champions League and more.' },
    { num: '2', title: 'Lock', desc: 'Your prediction locks at kickoff. Permanent record, no edits ever.' },
    { num: '3', title: 'Earn REP', desc: 'Correct predictions earn REP points for you and for Argentina in the Nation Battle.' },
  ]
  const competitions = [
    { flag: '🏴󠁧󠁢󠁥󠁮󠁧󠁿', name: 'Premier League 2026/27', status: 'LIVE', href: '/premier-league', color: '#8B5CF6' },
    { flag: '⭐', name: 'Champions League 2026/27', status: 'LIVE', href: '/ucl', color: '#A78BFA' },
    { flag: '🏆', name: 'FA Cup 2026/27', status: 'LIVE', href: '/fa-cup', color: '#8B5CF6' },
    { flag: '🇮🇳', name: 'Indian Super League', status: 'LIVE', href: '/indian-super-league', color: '#FF9933' },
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
        <div style={{ fontSize: '64px', marginBottom: '12px' }}>🇦🇷</div>
        <h1 style={{ fontFamily: 'Georgia, serif', fontSize: 'clamp(28px,6vw,44px)', marginBottom: '10px', fontWeight: 800 }}>
          Argentina Football Predictions
        </h1>
        <p style={{ color: '#9CA3AF', fontSize: '15px', maxWidth: '480px', margin: '0 auto 16px', lineHeight: 1.7 }}>
          Argentina won the 2022 World Cup, reached the 2026 final, and will co-host the 2030 tournament. Argentine forecasters on Flipseer predict Premier League and Champions League matches, building a permanent verified record and earning REP points for Argentina in the global Nation Battle.
        </p>
        <div style={{ display: 'inline-block', backgroundColor: 'rgba(245,158,11,0.1)', border: '1px solid rgba(245,158,11,0.4)', borderRadius: '999px', padding: '6px 16px', marginBottom: '20px' }}>
          <span style={{ fontSize: '12px', color: '#F59E0B', fontWeight: 'bold' }}>🇦🇷 Road to 2030: build your record now</span>
        </div>
        <div style={{ display: 'flex', gap: '12px', justifyContent: 'center', flexWrap: 'wrap' }}>
          <a href="/predict" style={{ backgroundColor: '#74ACDF', color: 'white', padding: '12px 28px', borderRadius: '10px', textDecoration: 'none', fontSize: '14px', fontWeight: 700 }}>
            ⚽ Predict for Argentina →
          </a>
          <a href="/leaderboard" style={{ backgroundColor: 'transparent', color: '#9CA3AF', border: '1px solid #1A3A1A', padding: '12px 28px', borderRadius: '10px', textDecoration: 'none', fontSize: '14px' }}>
            🏆 View Leaderboard
          </a>
        </div>
      </div>
      <div style={{ maxWidth: '700px', margin: '0 auto', padding: '32px 20px' }}>
        <div style={{ marginBottom: '32px' }}>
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
        <LeagueLinks current="/argentina" />
      </div>
    </main>
  )
}
