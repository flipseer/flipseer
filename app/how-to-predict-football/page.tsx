import type { Metadata } from 'next'
import LeagueLinks from '../../components/LeagueLinks'

export const metadata: Metadata = {
  title: 'How to Predict Football Accurately | Scoring Guide | Flipseer',
  description: 'How to predict football matches accurately: read recent form, respect home advantage, calibrate confidence and learn from misses. Plus how Flipseer scoring works. Free, no betting.',
  alternates: { canonical: 'https://flipseer.com/how-to-predict-football' },
  openGraph: {
    title: 'How to Predict Football Accurately | Flipseer',
    description: 'Six principles of accurate football prediction and how Flipseer scoring works. Build a permanent football reputation. Free, no betting.',
    url: 'https://flipseer.com/how-to-predict-football',
    images: [{ url: 'https://flipseer.com/og-image.png', width: 1200, height: 630 }],
  },
}

const TIPS = [
  {
    number: '01',
    icon: '📊',
    title: 'Study recent form, not reputation',
    content: "A team's last five matches tell you more than its trophy cabinet. A famous club that has lost three of its last five is a weaker pick than its name suggests. Check recent results before every prediction.",
    note: 'Try it: open any match on Flipseer and read the recent results before you pick.',
  },
  {
    number: '02',
    icon: '🏠',
    title: 'Home advantage is real, but it varies',
    content: 'Home teams consistently do better than the same teams away, thanks to travel, crowd and familiarity. The effect differs by league and by team, so weigh it alongside form. It matters most for newly promoted sides and for teams with a strong home record.',
    note: 'Check a team home and away record separately, not just its overall form.',
  },
  {
    number: '03',
    icon: '🎯',
    title: 'Calibrate your confidence',
    content: 'Most predictors are overconfident. Calls you make at 80% confidence should be right about 80% of the time. Compare your confidence with your actual results over many matches and the gap shows where you misjudge.',
    note: 'On Flipseer your confidence multiplies your points, from 0.8× below 40% up to 1.4× at 80% and above.',
  },
  {
    number: '04',
    icon: '😱',
    title: 'Upsets follow patterns',
    content: 'Upsets are rare but not random. They tend to come when a favourite is missing key players, when an underdog is fighting for survival, or in one-off knockout ties such as the FA Cup. Spotting those situations is how you find value.',
    note: 'A correctly called upset earns a +12 point bonus on Flipseer.',
  },
  {
    number: '05',
    icon: '🔒',
    title: 'Commit before kickoff',
    content: "Last-minute team news can change a match, but committing to a call before kickoff is what separates real football judgement from reactive guessing. You can't change your pick after the whistle, and that's what makes your record trustworthy.",
    note: 'Flipseer locks every prediction at kickoff. No edits, no deletions.',
  },
  {
    number: '06',
    icon: '📈',
    title: 'Review your misses',
    content: 'The most useful thing you can do is look back at the matches you got wrong. Were you overconfident? Did you ignore form? Did you pick your own club out of loyalty? Your record is a learning tool as well as a scoreboard.',
    note: 'Every prediction you make is saved in your journal on your profile.',
  },
]

const SCORING = [
  { label: 'Correct outcome', pts: '+10 pts' },
  { label: 'Goal difference bonus', pts: '+18 pts' },
  { label: 'Exact score bonus', pts: '+55 pts' },
  { label: 'Upset bonus', pts: '+12 pts' },
  { label: 'Confidence 80% and above', pts: '×1.4' },
  { label: 'Confidence 60–79%', pts: '×1.2' },
  { label: 'Confidence 40–59%', pts: '×1.0' },
  { label: 'Confidence below 40%', pts: '×0.8' },
  { label: 'Maximum per match', pts: '108 pts' },
]

export default function HowToPredictPage() {
  return (
    <main style={{ backgroundColor: '#0D1F0F', minHeight: '100vh', fontFamily: "-apple-system,'Segoe UI',Arial,sans-serif", color: 'white', paddingBottom: 80 }}>
      <style>{`
        .tip-card:hover{border-color:#8B5CF6!important}
        .tip-card{transition:border-color 0.15s}
      `}</style>

      <section style={{ background: 'linear-gradient(180deg,#071408 0%,#0D1F0F 100%)', padding: 'clamp(48px,10vw,80px) 20px clamp(40px,8vw,64px)', borderBottom: '1px solid #1A3A1A', textAlign: 'center' }}>
        <div style={{ fontSize: 'clamp(48px,12vw,72px)', marginBottom: 16 }}>🧠</div>
        <h1 style={{ fontSize: 'clamp(28px,6vw,48px)', fontWeight: 900, letterSpacing: '-1px', lineHeight: 1.1, marginBottom: 16 }}>
          How to Predict Football<br />
          <span style={{ color: '#8B5CF6' }}>Accurately</span>
        </h1>
        <p style={{ fontSize: 'clamp(14px,2.5vw,17px)', color: '#9CA3AF', lineHeight: 1.7, maxWidth: 520, margin: '0 auto 28px' }}>
          Football prediction is a skill, not luck. The best predictors study form, understand probability and keep an honest record. Here is how, and how Flipseer scores it.
        </p>
        <div style={{ display: 'flex', gap: 8, justifyContent: 'center', flexWrap: 'wrap' }}>
          <a href="/predict" style={{ backgroundColor: '#8B5CF6', color: 'white', padding: '13px 28px', borderRadius: 10, textDecoration: 'none', fontSize: 14, fontWeight: 700, boxShadow: '0 0 24px rgba(139,92,246,0.3)' }}>
            Predict Free →
          </a>
          <a href="/leaderboard" style={{ backgroundColor: 'transparent', color: '#9CA3AF', padding: '13px 20px', borderRadius: 10, textDecoration: 'none', fontSize: 14, border: '1px solid #1A3A1A' }}>
            See Top Predictors →
          </a>
        </div>
      </section>

      <section style={{ padding: '56px 20px', borderBottom: '1px solid #1A3A1A' }}>
        <div style={{ maxWidth: 720, margin: '0 auto' }}>
          <p style={{ fontSize: 11, color: '#8B5CF6', fontWeight: 700, letterSpacing: '3px', marginBottom: 20, textAlign: 'center' }}>
            6 PRINCIPLES OF ACCURATE FOOTBALL PREDICTION
          </p>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            {TIPS.map(({ number, icon, title, content, note }) => (
              <div key={number} className="tip-card" style={{ backgroundColor: '#0D2B14', border: '1px solid #1A3A1A', borderRadius: 14, padding: '24px 20px' }}>
                <div style={{ display: 'flex', gap: 14, alignItems: 'flex-start' }}>
                  <div style={{ fontSize: 11, color: '#8B5CF6', fontWeight: 700, letterSpacing: '1px', minWidth: 28, paddingTop: 3 }}>{number}</div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
                      <span style={{ fontSize: 20 }}>{icon}</span>
                      <h2 style={{ fontSize: 16, fontWeight: 800, color: 'white', margin: 0 }}>{title}</h2>
                    </div>
                    <p style={{ fontSize: 14, color: '#8895A3', lineHeight: 1.7, marginBottom: 10 }}>{content}</p>
                    <div style={{ backgroundColor: 'rgba(139,92,246,0.08)', border: '1px solid rgba(139,92,246,0.3)', borderRadius: 8, padding: '8px 12px', fontSize: 12, color: '#A78BFA', lineHeight: 1.5 }}>
                      {note}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section style={{ padding: '56px 20px', borderBottom: '1px solid #1A3A1A', backgroundColor: '#050E05' }}>
        <div style={{ maxWidth: 720, margin: '0 auto' }}>
          <h2 style={{ fontSize: 22, fontWeight: 800, marginBottom: 12 }}>How does football prediction scoring work on Flipseer?</h2>
          <p style={{ fontSize: 14, color: '#9CA3AF', lineHeight: 1.7, marginBottom: 16 }}>
            You pick the result before kickoff, add an optional exact score and set your confidence. Points are awarded after the final whistle: a base score for the outcome, bonuses for goal difference, exact score and upsets, then a confidence multiplier. The most you can earn from one match is 108 points.
          </p>
          <div style={{ backgroundColor: '#0D2B14', border: '1px solid #1A3A1A', borderRadius: 10, overflow: 'hidden' }}>
            {SCORING.map(({ label, pts }, i) => (
              <div key={label} style={{ display: 'flex', justifyContent: 'space-between', gap: 12, padding: '10px 16px', borderTop: i === 0 ? 'none' : '1px solid #1A3A1A', backgroundColor: i === SCORING.length - 1 ? 'rgba(46,158,94,0.08)' : 'transparent' }}>
                <span style={{ fontSize: 13, color: '#9CA3AF' }}>{label}</span>
                <span style={{ fontSize: 13, fontWeight: 700, color: '#F59E0B', whiteSpace: 'nowrap' }}>{pts}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section style={{ padding: '56px 20px', borderBottom: '1px solid #1A3A1A' }}>
        <div style={{ maxWidth: 720, margin: '0 auto' }}>
          <p style={{ fontSize: 11, color: '#8B5CF6', fontWeight: 700, letterSpacing: '3px', marginBottom: 16, textAlign: 'center' }}>WHY FLIPSEER IS DIFFERENT</p>
          <h2 style={{ fontSize: 'clamp(22px,4vw,32px)', fontWeight: 800, letterSpacing: '-0.5px', marginBottom: 20, textAlign: 'center' }}>Your predictions become a permanent record.</h2>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(200px,1fr))', gap: 12 }}>
            {[
              { icon: '🔒', title: 'Locked before kickoff', desc: 'No editing after the whistle. Your call stands.' },
              { icon: '📖', title: 'Permanent journal', desc: 'Every prediction in a public timeline. Your football CV.' },
              { icon: '🌍', title: 'Nation Battle', desc: 'Your points count for your nation worldwide.' },
              { icon: '🆓', title: 'Free, no betting', desc: 'No gambling and no paid tier. Just football knowledge.' },
            ].map(({ icon, title, desc }) => (
              <div key={title} style={{ backgroundColor: '#0D2B14', border: '1px solid #1A3A1A', borderRadius: 12, padding: '18px 16px', textAlign: 'center' }}>
                <div style={{ fontSize: 28, marginBottom: 8 }}>{icon}</div>
                <div style={{ fontSize: 14, fontWeight: 700, color: 'white', marginBottom: 6 }}>{title}</div>
                <div style={{ fontSize: 12, color: '#8895A3', lineHeight: 1.6 }}>{desc}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section style={{ padding: '56px 20px' }}>
        <div style={{ maxWidth: 560, margin: '0 auto', textAlign: 'center' }}>
          <h2 style={{ fontSize: 'clamp(22px,4vw,30px)', fontWeight: 800, marginBottom: 12 }}>Start building your football reputation today.</h2>
          <p style={{ color: '#8895A3', fontSize: 14, lineHeight: 1.7, marginBottom: 24 }}>
            Free. No betting. No card required.
          </p>
          <a href="/predict" style={{ display: 'inline-block', backgroundColor: '#8B5CF6', color: 'white', padding: '15px 40px', borderRadius: 10, textDecoration: 'none', fontSize: 16, fontWeight: 700, marginBottom: 24, boxShadow: '0 0 24px rgba(139,92,246,0.3)' }}>
            ⚽ Predict Matches Free →
          </a>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, justifyContent: 'center', marginBottom: 24 }}>
            {[
              { href: '/nations', label: '🌍 Nation Battle' },
              { href: '/leaderboard', label: '📊 Leaderboard' },
              { href: '/football-reputation', label: '⭐ Football Reputation' },
            ].map(({ href, label }) => (
              <a key={href} href={href} style={{ display: 'inline-block', backgroundColor: '#0D2B14', border: '1px solid #1A3A1A', borderRadius: 8, padding: '7px 14px', textDecoration: 'none', fontSize: 12, color: '#8895A3' }}>
                {label}
              </a>
            ))}
          </div>
          <LeagueLinks current="/how-to-predict-football" />
        </div>
      </section>
    </main>
  )
}
