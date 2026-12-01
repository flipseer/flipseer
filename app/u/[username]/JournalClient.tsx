'use client';
import { useState, useEffect } from 'react';
import { createClient } from '@/lib/supabase-browser';
const supabase = createClient();

const COMP_SHORT: { [key: string]: string } = {
  'EPL 2026/27': 'EPL',
  'UCL 2026/27': 'UCL',
  'Liga 1 2026/27': 'Liga 1',
  'Ghana PL 2026/27': 'Ghana PL',
  'NPFL 2026/27': 'NPFL',
  'ISL 2026/27': 'ISL',
  'World Cup 2026 (Archive)': 'WC26',
};
const COMP_COLOR: { [key: string]: string } = {
  'EPL': '#4C1D95',
  'UCL': '#1e3a5f',
  'Liga 1': '#7F1D1D',
  'Ghana PL': '#78350F',
  'NPFL': '#064E3B',
  'ISL': '#78350F',
  'WC26': '#713f12',
};

// ── SHARE CARD MODAL ──
function ShareCard({ prediction, matchName, username, onClose }: {
  prediction: any; matchName: string; username: string; onClose: () => void;
}) {
  const parts = matchName.split(' vs ');
  const home = parts[0] || 'Home';
  const away = parts[1] || 'Away';
  const outcomeLabel = prediction.predicted_outcome === 'home' ? home
    : prediction.predicted_outcome === 'away' ? away : 'Draw';
  const hasResult = prediction.points_earned !== null;
  const won = prediction.points_earned > 0;
  const profileUrl = 'https://flipseer.com/u/' + username;
  const isEPL = (prediction.matches?.competition || '').includes('EPL');
  const hashtag = isEPL ? '#PremierLeague #EPL2027 #Flipseer' : '#Flipseer';
  const shareText = hasResult
    ? 'I predicted ' + outcomeLabel + ' in ' + matchName + ' with ' + prediction.confidence_pct + '% confidence - ' + (won ? 'earned +' + prediction.points_earned + ' pts!' : 'got it wrong this time') + '\n\nSee my full record: ' + profileUrl + '\n\n' + hashtag
    : 'I just predicted ' + outcomeLabel + ' in ' + matchName + ' with ' + prediction.confidence_pct + '% confidence!\n\nSee my record: ' + profileUrl + '\n\n' + hashtag;
  const encodedText = encodeURIComponent(shareText);
  const encodedUrl = encodeURIComponent(profileUrl);
  const accentColor = isEPL ? '#8B5CF6' : '#2E9E5E';
  return (
    <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.85)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, padding: '20px' }} onClick={onClose}>
      <div onClick={e => e.stopPropagation()} style={{ width: '100%', maxWidth: '400px', backgroundColor: '#0D1F0F', border: '1px solid ' + accentColor, borderRadius: '20px', overflow: 'hidden', boxShadow: '0 0 60px ' + accentColor + '50' }}>
        <div style={{ background: isEPL ? 'linear-gradient(135deg, #4C1D95, #8B5CF6)' : 'linear-gradient(135deg, #1A7A4A, #2E9E5E)', padding: '16px 20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span style={{ fontSize: '16px', fontWeight: 'bold', color: 'white' }}>⚽ FLIPSEER</span>
          <span style={{ fontSize: '11px', color: 'rgba(255,255,255,0.8)', backgroundColor: 'rgba(0,0,0,0.2)', padding: '3px 10px', borderRadius: '999px' }}>
            {isEPL ? 'Premier League 2026/27' : 'Flipseer'}
          </span>
        </div>
        <div style={{ padding: '24px' }}>
          <div style={{ fontSize: '16px', fontWeight: 'bold', color: 'white', marginBottom: '16px', textAlign: 'center' }}>{matchName}</div>
          <div style={{ backgroundColor: '#0D2B14', border: '1px solid #1A7A4A', borderRadius: '12px', padding: '16px', marginBottom: '16px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '10px' }}>
              <div>
                <div style={{ fontSize: '11px', color: '#6B7280', marginBottom: '3px' }}>MY PICK</div>
                <div style={{ fontSize: '18px', fontWeight: 'bold', color: accentColor }}>{outcomeLabel}</div>
              </div>
              <div style={{ textAlign: 'right' }}>
                <div style={{ fontSize: '11px', color: '#6B7280', marginBottom: '3px' }}>CONFIDENCE</div>
                <div style={{ fontSize: '18px', fontWeight: 'bold', color: accentColor }}>{prediction.confidence_pct}%</div>
              </div>
            </div>
            {hasResult ? (
              <div style={{ textAlign: 'center', backgroundColor: won ? 'rgba(139,92,246,0.15)' : 'rgba(127,29,29,0.15)', border: '1px solid ' + (won ? accentColor : '#7F1D1D'), borderRadius: '8px', padding: '8px', fontSize: '14px', fontWeight: 'bold', color: won ? '#C4B5FD' : '#FCA5A5' }}>
                {won ? '+' + prediction.points_earned + ' pts earned' : '0 pts - Missed this one'}
              </div>
            ) : (
              <div style={{ textAlign: 'center', backgroundColor: 'rgba(107,114,128,0.1)', border: '1px solid #374151', borderRadius: '8px', padding: '8px', fontSize: '13px', color: '#6B7280' }}>
                Awaiting result
              </div>
            )}
          </div>
          <div style={{ display: 'flex', gap: '10px', justifyContent: 'center', marginBottom: '16px' }}>
            {[
              { name: 'X', label: 'X', bg: '#000000', url: 'https://twitter.com/intent/tweet?text=' + encodedText + '&url=' + encodedUrl },
              { name: 'Facebook', label: 'f', bg: '#1877F2', url: 'https://www.facebook.com/sharer/sharer.php?u=' + encodedUrl + '&quote=' + encodedText },
              { name: 'WhatsApp', label: 'W', bg: '#25D366', url: 'https://wa.me/?text=' + encodedText },
            ].map(({ name, label, bg, url }) => (
              <a key={name} href={url} target="_blank" rel="noopener noreferrer"
                style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '4px', backgroundColor: bg, color: 'white', padding: '12px 8px', borderRadius: '12px', textDecoration: 'none' }}>
                <span style={{ fontSize: '18px', fontWeight: 'bold' }}>{label}</span>
                <span style={{ fontSize: '10px', opacity: 0.9 }}>{name}</span>
              </a>
            ))}
          </div>
          <button onClick={onClose} style={{ backgroundColor: 'transparent', border: '1px solid #374151', color: '#6B7280', padding: '8px 24px', borderRadius: '8px', cursor: 'pointer', fontSize: '13px', width: '100%' }}>Close</button>
        </div>
      </div>
    </div>
  );
}

export default function JournalClient({
  profile,
  predictions,
  matches,
  badges,
  username,
  isOwner,
}: {
  profile: any;
  predictions: any[];
  matches: any[];
  badges: any[];
  username: string;
  isOwner: boolean;
}) {
  const [activeFilter, setActiveFilter] = useState<'all' | 'correct' | 'wrong' | 'pending'>('all');
  const [shareCard, setShareCard] = useState<any>(null);

  // ── COMPETITION BREAKDOWN (pure client math on props) ──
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
  const compEntries = Object.entries(compStats)
    .filter(([, s]) => s.total >= 3)
    .sort((a, b) => (b[1].correct / b[1].total) - (a[1].correct / a[1].total));

  // ── FILTER PREDICTIONS ──
  const filtered = predictions.filter(p => {
    if (activeFilter === 'all') return true;
    if (activeFilter === 'pending') return !p.prediction_processed;
    if (activeFilter === 'correct') return p.prediction_processed && p.points_earned > 0;
    if (activeFilter === 'wrong') return p.prediction_processed && p.points_earned === 0;
    return true;
  });

  const totalPredictions = predictions.length;
  const correctPredictions = predictions.filter(p => p.prediction_processed && p.points_earned > 0).length;
  const accuracyPct = totalPredictions > 0 ? Math.round((correctPredictions / predictions.filter(p => p.prediction_processed).length) * 100) || 0 : 0;
  const totalPoints = predictions.reduce((sum, p) => sum + (p.points_earned || 0), 0);

  return (
    <main style={{ backgroundColor: '#0D1F0F', minHeight: '100vh', fontFamily: 'Arial, sans-serif', color: 'white' }}>
      {shareCard && (
        <ShareCard
          prediction={shareCard.prediction}
          matchName={shareCard.matchName}
          username={username}
          onClose={() => setShareCard(null)}
        />
      )}

      {/* HERO */}
      <section style={{ textAlign: 'center', padding: '40px 20px 24px', background: 'linear-gradient(180deg, #1A0B2E 0%, #0D1F0F 100%)' }}>
        <div style={{ width: '72px', height: '72px', background: 'linear-gradient(135deg, #8B5CF6, #4C1D95)', borderRadius: '18px', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 14px', fontSize: '32px', boxShadow: '0 0 24px rgba(139,92,246,0.4)' }}>
          ⚽
        </div>
        <h1 style={{ fontFamily: 'Georgia, serif', fontSize: '24px', marginBottom: '4px' }}>@{username}</h1>
        <p style={{ color: '#8B5CF6', fontSize: '13px', marginBottom: '12px', fontWeight: 'bold' }}>
          {profile?.rank_icon || '🥉'} {profile?.rank || 'Rookie'} Forecaster
        </p>

        {/* STATS ROW */}
        <div style={{ display: 'flex', justifyContent: 'center', gap: '24px', marginBottom: '16px' }}>
          {[
            { value: totalPoints, label: 'REP', color: '#8B5CF6' },
            { value: totalPredictions, label: 'PICKS', color: '#9CA3AF' },
            { value: accuracyPct + '%', label: 'ACC', color: '#F59E0B' },
          ].map(({ value, label, color }) => (
            <div key={label} style={{ textAlign: 'center' }}>
              <div style={{ fontSize: '22px', fontWeight: 'bold', color, fontFamily: 'Georgia, serif' }}>{value}</div>
              <div style={{ fontSize: '9px', color: '#4B5563', letterSpacing: '1px' }}>{label}</div>
            </div>
          ))}
        </div>

        <div style={{ display: 'flex', gap: '8px', justifyContent: 'center', flexWrap: 'wrap' }}>
          {badges.length > 0 && (
            <span style={{ backgroundColor: '#1C1A3A', border: '1px solid #8B5CF6', borderRadius: '999px', padding: '4px 14px', fontSize: '11px', color: '#C4B5FD', fontWeight: 'bold' }}>
              🏅 {badges.length} badge{badges.length !== 1 ? 's' : ''}
            </span>
          )}
          {isOwner && (
            <a href="/profile" style={{ backgroundColor: '#0D2B14', border: '1px solid #2E9E5E', borderRadius: '999px', padding: '4px 14px', fontSize: '11px', color: '#2E9E5E', fontWeight: 'bold', textDecoration: 'none' }}>
              Edit Profile →
            </a>
          )}
        </div>
      </section>

      <div style={{ maxWidth: '600px', margin: '0 auto', padding: '0 16px 40px' }}>

        {/* ── COMPETITION BREAKDOWN ── */}
        {compEntries.length > 0 && (
          <div style={{ marginBottom: '20px', backgroundColor: '#0D2B14', border: '1px solid #1A7A4A', borderRadius: '14px', padding: '16px 20px' }}>
            <div style={{ fontSize: '10px', color: '#4B5563', letterSpacing: 2, marginBottom: '12px', fontWeight: 600 }}>COMPETITION FORM</div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {compEntries.map(([comp, s]) => {
                const pct = Math.round((s.correct / s.total) * 100);
                const color = pct >= 70 ? '#2E9E5E' : pct >= 50 ? '#F59E0B' : '#EF4444';
                const bgColor = COMP_COLOR[comp] || '#1A3A1A';
                return (
                  <div key={comp} style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <span style={{
                      fontSize: '9px', fontWeight: 700, color: '#9CA3AF',
                      backgroundColor: bgColor, padding: '2px 7px',
                      borderRadius: '4px', letterSpacing: '0.5px', minWidth: '54px', textAlign: 'center',
                    }}>{comp}</span>
                    <div style={{ flex: 1, height: '6px', backgroundColor: '#1A3A1A', borderRadius: '999px', overflow: 'hidden' }}>
                      <div style={{ width: pct + '%', height: '100%', backgroundColor: color, borderRadius: '999px', transition: 'width 0.8s ease' }} />
                    </div>
                    <span style={{ fontSize: '12px', fontWeight: 700, color, minWidth: '36px', textAlign: 'right' }}>{pct}%</span>
                    <span style={{ fontSize: '10px', color: '#4B5563', minWidth: '40px' }}>{s.correct}/{s.total}</span>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* BADGES */}
        {badges.length > 0 && (
          <div style={{ marginBottom: '20px' }}>
            <div style={{ fontSize: '10px', color: '#4B5563', letterSpacing: 2, marginBottom: '10px', fontWeight: 600 }}>BADGES</div>
            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
              {badges.map((b: any) => (
                <div key={b.id} title={b.badge_label} style={{ backgroundColor: '#0D2B14', border: '1px solid #2D1B69', borderRadius: '10px', padding: '8px 12px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <span style={{ fontSize: '18px' }}>{b.badge_icon}</span>
                  <span style={{ fontSize: '11px', color: '#9CA3AF' }}>{b.badge_label}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* FILTER TABS */}
        <div style={{ display: 'flex', gap: '6px', marginBottom: '16px', overflowX: 'auto', paddingBottom: '4px' }}>
          {(['all', 'correct', 'wrong', 'pending'] as const).map(f => (
            <button key={f} onClick={() => setActiveFilter(f)}
              style={{ flexShrink: 0, padding: '6px 16px', borderRadius: '999px', border: '1px solid', borderColor: activeFilter === f ? '#8B5CF6' : '#1A3A1A', backgroundColor: activeFilter === f ? '#4C1D95' : 'transparent', color: activeFilter === f ? 'white' : '#6B7280', cursor: 'pointer', fontSize: '12px', fontWeight: activeFilter === f ? 'bold' : 'normal', textTransform: 'capitalize' }}>
              {f === 'all' ? 'All' : f === 'correct' ? '✅ Correct' : f === 'wrong' ? '❌ Wrong' : '⏳ Pending'}
            </button>
          ))}
        </div>

        {/* PREDICTION COUNT */}
        <div style={{ fontSize: '12px', color: '#6B7280', marginBottom: '12px' }}>
          {filtered.length} prediction{filtered.length !== 1 ? 's' : ''}
        </div>

        {/* PREDICTIONS LIST */}
        {filtered.length === 0 ? (
          <div style={{ backgroundColor: '#0D2B14', border: '1px solid #1A7A4A', borderRadius: '14px', padding: '40px', textAlign: 'center' }}>
            <div style={{ fontSize: '40px', marginBottom: '12px' }}>📖</div>
            <p style={{ color: '#6B7280', fontSize: '14px', margin: 0 }}>No predictions here yet.</p>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {filtered.map((p) => {
              const match = p.matches;
              const homeName = match?.home_team || 'Home';
              const awayName = match?.away_team || 'Away';
              const matchName = homeName + ' vs ' + awayName;
              const outcomeLabel = p.predicted_outcome === 'home' ? homeName
                : p.predicted_outcome === 'away' ? awayName : 'Draw';
              const hasResult = p.points_earned !== null && p.points_earned !== undefined;
              const won = p.points_earned > 0;
              const comp = match?.competition || 'World Cup 2026 (Archive)';
              const isEPL = comp.includes('EPL');
              const accentColor = isEPL ? '#8B5CF6' : '#2E9E5E';
              return (
                <div key={p.id} style={{ backgroundColor: '#0D2B14', border: '1px solid ' + (hasResult ? (won ? accentColor : '#7F1D1D') : '#1A7A4A'), borderRadius: '14px', padding: '18px 20px' }}>
                  <div style={{ marginBottom: '8px' }}>
                    <span style={{ fontSize: '10px', color: isEPL ? '#8B5CF6' : '#F59E0B', backgroundColor: '#0D1F0F', border: '1px solid #1A3A1A', padding: '2px 8px', borderRadius: '999px' }}>
                      {comp}
                    </span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
                    <span style={{ fontSize: '14px', fontWeight: 'bold' }}>{matchName}</span>
                    {hasResult ? (
                      <span style={{ fontSize: '12px', backgroundColor: won ? (isEPL ? '#4C1D95' : '#1A7A4A') : '#7F1D1D', color: won ? (isEPL ? '#C4B5FD' : '#6EE7B7') : '#FCA5A5', padding: '3px 12px', borderRadius: '999px', fontWeight: 'bold' }}>
                        {won ? '+' + p.points_earned + ' pts ✅' : '0 pts ❌'}
                      </span>
                    ) : (
                      <span style={{ fontSize: '11px', backgroundColor: '#1A3A20', color: '#6B7280', padding: '3px 10px', borderRadius: '999px' }}>Pending ⏳</span>
                    )}
                  </div>
                  {won && (p.base_points > 0 || p.exact_bonus > 0 || p.goal_diff_bonus > 0 || p.upset_bonus > 0) && (
                    <div style={{ backgroundColor: '#0D1F0F', borderRadius: '8px', padding: '8px 12px', marginBottom: '10px', display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                      {p.base_points > 0 && <span style={{ fontSize: '11px', color: '#2E9E5E' }}>✅ +{p.base_points}</span>}
                      {p.goal_diff_bonus > 0 && <span style={{ fontSize: '11px', color: '#3B82F6' }}>📐 +{p.goal_diff_bonus}</span>}
                      {p.exact_bonus > 0 && <span style={{ fontSize: '11px', color: '#F59E0B' }}>🎯 +{p.exact_bonus}</span>}
                      {p.upset_bonus > 0 && <span style={{ fontSize: '11px', color: '#8B5CF6' }}>😱 +{p.upset_bonus}</span>}
                      {p.confidence_multiplier > 1 && <span style={{ fontSize: '11px', color: '#FB923C' }}>x{p.confidence_multiplier}</span>}
                    </div>
                  )}
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                    <div>
                      <span style={{ fontSize: '12px', color: '#9CA3AF' }}>Pick: </span>
                      <span style={{ fontSize: '14px', color: accentColor, fontWeight: 'bold' }}>{outcomeLabel}</span>
                    </div>
                    <div>
                      <span style={{ fontSize: '12px', color: '#9CA3AF' }}>Confidence: </span>
                      <span style={{ fontSize: '14px', color: accentColor, fontWeight: 'bold' }}>{p.confidence_pct}%</span>
                    </div>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div style={{ fontSize: '11px', color: '#4B5563' }}>
                      {new Date(p.created_at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}
                    </div>
                    <button onClick={() => setShareCard({ prediction: p, matchName })}
                      style={{ display: 'flex', alignItems: 'center', gap: '6px', backgroundColor: isEPL ? '#4C1D95' : '#1A7A4A', color: 'white', border: 'none', padding: '7px 16px', borderRadius: '999px', fontSize: '12px', fontWeight: 'bold', cursor: 'pointer' }}>
                      🔗 Share
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </main>
  );
}
