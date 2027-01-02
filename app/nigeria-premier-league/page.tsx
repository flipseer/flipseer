import type { Metadata } from 'next'
import LeagueLinks from '../../components/LeagueLinks'

export const metadata: Metadata = {
  title: 'NPFL Predictions 2026/27 | Nigeria Premier Football League | Flipseer',
  description: 'NPFL predictions on Flipseer are coming soon. The 2026/27 Nigeria Premier Football League season resumes on 14 February 2027. Predict EPL, UCL and more now. Free forever. No betting.',
  alternates: { canonical: 'https://flipseer.com/nigeria-premier-league' },
  openGraph: {
    title: 'NPFL Predictions 2026/27 | Flipseer',
    description: 'NPFL predictions are coming soon to Flipseer. Build your football reputation on EPL, UCL, FA Cup and more in the meantime. Free forever. No betting.',
    url: 'https://flipseer.com/nigeria-premier-league',
    images: [{ url: 'https://flipseer.com/og-image.png', width: 1200, height: 630 }],
  },
}

export default function NigeriaPremierLeaguePage() {
  const facts = [
    { label: 'Season', value: '2026/27 started on 28 August 2026' },
    { label: 'Resumes', value: '14 February 2027 after a break for the election period' },
    { label: 'Defending champions', value: 'Rangers International' },
    { label: 'Newly promoted', value: 'Sporting Lagos, Ranchers Bees, Doma United, Inter Lagos' },
  ]
  const links = [
    { href: '/predict', label: '⚽ Predict Matches' },
    { href: '/premier-league', label: '🏴 Premier League' },
    { href: '/fa-cup', label: '🏆 FA Cup' },
    { href: '/nations', label: '🌍 Nation Battle' },
    { href: '/leaderboard', label: '📊 Leaderboard' },
    { href: '/groups', label: '👥 Private Leagues' },
  ]
  return (
    <main style={{ backgroundColor: '#0D1F0F', minHeight: '100vh', fontFamily: 'Arial, sans-serif', color: 'white', paddingBottom: '60px' }}>
      <div style={{ background: 'linear-gradient(180deg, #0D2B14 0%, #0D1F0F 100%)', padding: '48px 20px 32px', textAlign: 'center', borderBottom: '1px solid #1A3A1A' }}>
        <div style={{ fontSize: '56px', marginBottom: '12px' }}>🇳🇬</div>
        <h1 style={{ fontFamily: 'Georgia, serif', fontSize: 'clamp(26px,5vw,40px)', marginBottom: '10px', fontWeight: 800 }}>
          NPFL Predictions 2026/27
        </h1>
        <p style={{ color: '#9CA3AF', fontSize: '15px', maxWidth: '520px', margin: '0 auto 16px', lineHeight: 1.7 }}>
          Nigeria Premier Football League predictions are coming soon to Flipseer. Until then, start building your permanent football record on the leagues that are open now.
        </p>
        <div style={{ display: 'inline-block', backgroundColor: 'rgba(0,135,81,0.12)', border: '1px solid rgba(0,135,81,0.5)', borderRadius: '999px', padding: '5px 16px', marginBottom: '20px' }}>
          <span style={{ fontSize: '12px', color: '#34D399', fontWeight: 'bold' }}>⏳ NPFL resumes 14 Feb 2027</span>
        </div>
        <div style={{ display: 'flex', gap: '12px', justifyContent: 'center', flexWrap: 'wrap' }}>
          <a href="/predict" style={{ backgroundColor: '#008751', color: 'white', padding: '12px 28px', borderRadius: '10px', textDecoration: 'none', fontSize: '14px', fontWeight: 700 }}>
            ⚽ Predict live matches →
          </a>
          <a href="https://t.me/flipseer" target="_blank" rel="noopener noreferrer" style={{ backgroundColor: 'transparent', color: '#9CA3AF', border: '1px solid #1A3A1A', padding: '12px 28px', borderRadius: '10px', textDecoration: 'none', fontSize: '14px' }}>
            📣 Get alerts on Telegram
          </a>
        </div>
      </div>
      <div style={{ maxWidth: '700px', margin: '0 auto', padding: '32px 20px' }}>
        <h2 style={{ fontFamily: 'Georgia, serif', fontSize: '22px', marginBottom: '16px' }}>NPFL 2026/27 at a glance</h2>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginBottom: '32px' }}>
          {facts.map(({ label, value }) => (
            <div key={label} style={{ backgroundColor: '#0D2B14', border: '1px solid #1A3A1A', borderRadius: '10px', padding: '12px 16px' }}>
              <div style={{ fontSize: '10px', color: '#008751', fontWeight: 700, letterSpacing: '2px', marginBottom: '4px' }}>{label.toUpperCase()}</div>
              <div style={{ fontSize: '14px', color: 'white' }}>{value}</div>
            </div>
          ))}
        </div>

        <h2 style={{ fontFamily: 'Georgia, serif', fontSize: '22px', marginBottom: '12px' }}>Predict while you wait</h2>
        <p style={{ fontSize: '14px', color: '#9CA3AF', lineHeight: 1.8, marginBottom: '16px' }}>
          Flipseer is free, with no betting. You pick the result before kickoff, it locks at kickoff, and every correct call builds one permanent Football Reputation across every competition. Your record carries over when NPFL goes live, and your points count for Nigeria in the global Nation Battle.
        </p>
        <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', marginBottom: '32px' }}>
          {links.map(({ href, label }) => (
            <a key={href} href={href} style={{ backgroundColor: '#0D2B14', border: '1px solid #1A3A1A', color: '#9CA3AF', padding: '8px 16px', borderRadius: '8px', textDecoration: 'none', fontSize: '13px' }}>
              {label}
            </a>
          ))}
        </div>

        <LeagueLinks current="/nigeria-premier-league" />
      </div>
    </main>
  )
}
