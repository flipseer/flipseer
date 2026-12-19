import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Offline | Flipseer',
  robots: { index: false, follow: false },
};

export default function OfflinePage() {
  return (
    <main style={{
      minHeight: '70vh', display: 'flex', flexDirection: 'column',
      alignItems: 'center', justifyContent: 'center', textAlign: 'center',
      padding: '40px 24px', color: 'white',
    }}>
      <div style={{ fontSize: 56, marginBottom: 12 }}>⚽</div>
      <h1 style={{ fontSize: 24, fontWeight: 800, marginBottom: 8 }}>You are offline</h1>
      <p style={{ fontSize: 15, color: '#8895A3', maxWidth: 340, lineHeight: 1.5, marginBottom: 24 }}>
        Your saved predictions are safe. Reconnect to see live scores and make new picks.
      </p>
      <a href="/predict" style={{
        backgroundColor: '#2E9E5E', color: 'white', borderRadius: 10,
        padding: '12px 24px', fontWeight: 700, fontSize: 15, textDecoration: 'none',
      }}>
        Try again
      </a>
    </main>
  );
}
