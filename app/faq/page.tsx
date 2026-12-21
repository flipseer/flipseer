import type { Metadata } from 'next'
import Link from 'next/link'

export const metadata: Metadata = {
  title: 'FAQ | Flipseer',
  description:
    'How Flipseer works: free football predictions, points, kick-off lock, private leagues and the leagues we cover (EPL, Champions League, FA Cup, Liga 1, Ghana PL, ISL).',
}

const FAQS = [
  {
    q: 'Is Flipseer free to use?',
    a: 'Yes, completely free. No subscription, no hidden fees, no betting involved.',
  },
  {
    q: 'Is this gambling or betting?',
    a: 'No. Flipseer is purely a reputation and skill platform. There are no odds, no stakes and no money at any point. You predict matches to earn points and build your forecasting record.',
  },
  {
    q: 'Which matches and leagues are available?',
    a: 'Premier League, UEFA Champions League, FA Cup, Liga 1 (Indonesia), Ghana Premier League and the Indian Super League. NPFL (Nigeria) is coming soon. Major international tournaments such as AFCON 2027 and the Asian Cup 2027 are added as they approach.',
  },
  {
    q: 'How do I start?',
    a: 'Open the Predict page, pick a match and choose Home Win, Draw or Away Win. You can add a confidence level and an exact score if you want extra points. You will be asked to sign in so your pick is saved to your record.',
  },
  {
    q: 'How do I earn points?',
    a: 'You earn points for correct predictions made before kick-off. The more accurate your call, the more you earn. Exact score predictions and correct upset calls earn bonus points on top.',
  },
  {
    q: 'What is an exact score prediction?',
    a: 'After picking a match outcome (Home Win / Draw / Away Win), you can also predict the exact scoreline (e.g. 2–1). If you get it right, you earn 25 bonus points.',
  },
  {
    q: 'What is the upset bonus?',
    a: 'If the underdog wins and you predicted it correctly, you earn an extra 12 bonus points. It rewards bold, brave calls.',
  },
  {
    q: 'When do predictions lock?',
    a: 'At kick-off. You can change your prediction any time before the match starts. Once it kicks off, your pick is locked permanently, so every record on Flipseer is honest.',
  },
  {
    q: 'What is the Forecast Journal?',
    a: 'Your Forecast Journal is your permanent prediction history: every match you predicted, your pick, your confidence level and the points earned. It is your football reputation on record.',
  },
  {
    q: 'How do the leaderboards work?',
    a: 'Players are ranked by total points earned. There is a global leaderboard, national leaderboards so you can compete with fans from your country, and leaderboards for each competition.',
  },
  {
    q: 'What are private leagues?',
    a: 'A private league is a group you create for your friends, family or WhatsApp football group. Share the invite link, everyone predicts the same matches, and you get your own table to settle the arguments.',
  },
  {
    q: 'Can I get match alerts?',
    a: 'Yes. After you save a prediction you can turn on match alerts to get a reminder before kick-off and a notification when your prediction is scored. You can also install Flipseer to your home screen. Weekly report-card emails have an unsubscribe link.',
  },
]

export default function FAQ() {
  return (
    <main
      style={{
        backgroundColor: '#0D1F0F',
        minHeight: '100vh',
        fontFamily: 'Arial, sans-serif',
        color: 'white',
        padding: '40px 20px',
      }}
    >
      <div style={{ maxWidth: '700px', margin: '0 auto' }}>
        <h1
          style={{
            fontFamily: 'Georgia, serif',
            fontSize: '36px',
            color: '#2E9E5E',
            marginBottom: '8px',
          }}
        >
          FAQ
        </h1>
        <p style={{ color: '#9CA3AF', fontSize: '14px', marginBottom: '40px' }}>
          Everything you need to know about Flipseer.
        </p>

        {FAQS.map((faq, i) => (
          <div
            key={i}
            style={{
              backgroundColor: '#0D2B14',
              border: '1px solid #1A7A4A',
              borderRadius: '12px',
              padding: '20px',
              marginBottom: '16px',
            }}
          >
            <h2
              style={{
                fontSize: '16px',
                color: '#2E9E5E',
                marginTop: 0,
                marginBottom: '10px',
              }}
            >
              {faq.q}
            </h2>
            <p
              style={{
                color: '#D1FAE5',
                lineHeight: '1.7',
                fontSize: '14px',
                margin: 0,
              }}
            >
              {faq.a}
            </p>
          </div>
        ))}

        <div
          style={{
            textAlign: 'center',
            marginTop: '40px',
            display: 'flex',
            gap: '12px',
            justifyContent: 'center',
            flexWrap: 'wrap',
          }}
        >
          <Link
            href="/predict"
            style={{
              backgroundColor: '#1A7A4A',
              color: 'white',
              padding: '14px 32px',
              borderRadius: '8px',
              textDecoration: 'none',
              fontSize: '16px',
              fontWeight: 'bold',
            }}
          >
            Predict a match →
          </Link>
          <Link
            href="/groups"
            style={{
              border: '1px solid #1A7A4A',
              color: '#D1FAE5',
              padding: '14px 32px',
              borderRadius: '8px',
              textDecoration: 'none',
              fontSize: '16px',
              fontWeight: 'bold',
            }}
          >
            Start a private league
          </Link>
        </div>
      </div>
    </main>
  )
}
