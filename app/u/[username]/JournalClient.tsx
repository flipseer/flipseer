{/* ── COMPETITION BREAKDOWN ── */}
{(() => {
  const compStats: Record<string, { correct: number; total: number }> = {};
  predictions.forEach(p => {
    const comp = COMP_SHORT[p.matches?.competition || ''] || (p.matches?.competition?.split(' ')[0] || '');
    if (!comp) return;
    if (!compStats[comp]) compStats[comp] = { correct: 0, total: 0 };
    if (p.prediction_processed) {
      compStats[comp].total++;
      if (p.points_earned > 0) compStats[comp].correct++;
    }
  });
  const entries = Object.entries(compStats)
    .filter(([, s]) => s.total >= 3)
    .sort((a, b) => (b[1].correct / b[1].total) - (a[1].correct / a[1].total));
  if (entries.length === 0) return null;
  return (
    <div style={{ marginBottom: 16 }}>
      <div style={{ fontSize: 10, color: '#4B5563', letterSpacing: 2, marginBottom: 8, fontWeight: 600 }}>COMPETITION FORM</div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
        {entries.map(([comp, s]) => {
          const pct = Math.round((s.correct / s.total) * 100);
          const color = pct >= 70 ? '#2E9E5E' : pct >= 50 ? '#F59E0B' : '#EF4444';
          const bgColor = COMP_COLOR[comp] || COMP_COLOR[comp + ' 2026/27'] || '#1A3A1A';
          return (
            <div key={comp} style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <span style={{
                fontSize: 9, fontWeight: 700, color: '#9CA3AF',
                backgroundColor: bgColor, padding: '2px 7px',
                borderRadius: 4, letterSpacing: '0.5px', minWidth: 54, textAlign: 'center',
              }}>{comp}</span>
              <div style={{ flex: 1, height: 6, backgroundColor: '#1A3A1A', borderRadius: 999, overflow: 'hidden' }}>
                <div style={{ width: `${pct}%`, height: '100%', backgroundColor: color, borderRadius: 999, transition: 'width 0.8s ease' }} />
              </div>
              <span style={{ fontSize: 12, fontWeight: 700, color, minWidth: 36, textAlign: 'right' }}>{pct}%</span>
              <span style={{ fontSize: 10, color: '#4B5563', minWidth: 40 }}>{s.correct}/{s.total}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
})()}
