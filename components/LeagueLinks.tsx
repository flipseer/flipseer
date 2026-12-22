import Link from 'next/link';

// Server component: cross-links every live league and the upcoming tournaments.
// Drop it near the bottom of any league hub:  <LeagueLinks current="/premier-league" />

type Item = { label: string; href: string | null; note?: string };

const LIVE: Item[] = [
  { label: 'Premier League', href: '/premier-league' },
  { label: 'Champions League', href: '/ucl' },
  { label: 'FA Cup', href: '/fa-cup' },
  { label: 'Liga 1', href: '/indonesia' },
  { label: 'Ghana Premier League', href: '/ghana-premier-league' },
  { label: 'Indian Super League', href: '/indian-super-league' },
];

const SOON: Item[] = [
  { label: 'AFCON 2027', href: '/afcon', note: 'Jun 2027' },
  { label: 'Asian Cup 2027', href: '/asian-cup-2027', note: 'Dec 2027' },
  { label: 'NPFL (Nigeria)', href: null, note: 'Coming soon' },
];

function chip(item: Item, soon: boolean) {
  const style = {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '6px',
    padding: '8px 14px',
    borderRadius: '999px',
    border: soon ? '1px dashed #1A3A1A' : '1px solid #1A7A4A',
    backgroundColor: soon ? 'transparent' : '#071A09',
    color: soon ? '#9CA3AF' : '#D1FAE5',
    fontSize: '13px',
    textDecoration: 'none',
  } as const;
  const inner = (
    <>
      {item.label}
      {item.note && <span style={{ fontSize: '10px', color: '#6B7280' }}>{item.note}</span>}
    </>
  );
  return item.href ? (
    <Link key={item.label} href={item.href} style={style}>
      {inner}
    </Link>
  ) : (
    <span key={item.label} style={style}>
      {inner}
    </span>
  );
}

export default function LeagueLinks({ current }: { current?: string }) {
  return (
    <section
      style={{
        backgroundColor: '#0D2B14',
        border: '1px solid #1A3A1A',
        borderRadius: '14px',
        padding: '20px',
        margin: '0 0 24px 0',
      }}
    >
      <h2 style={{ fontFamily: 'Georgia, serif', fontSize: '18px', margin: '0 0 12px 0', color: 'white' }}>
        Predict every league
      </h2>

      <div style={{ fontSize: '10px', color: '#2E9E5E', letterSpacing: '2px', fontWeight: 600, marginBottom: '8px' }}>
        LIVE NOW
      </div>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginBottom: '16px' }}>
        {LIVE.filter((l) => l.href !== current).map((l) => chip(l, false))}
      </div>

      <div style={{ fontSize: '10px', color: '#F59E0B', letterSpacing: '2px', fontWeight: 600, marginBottom: '8px' }}>
        COMING SOON
      </div>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
        {SOON.filter((l) => l.href !== current).map((l) => chip(l, true))}
      </div>
    </section>
  );
}
