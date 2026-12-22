import { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { createClient } from '@supabase/supabase-js';
import MatchPageClient from './MatchPageClient';

export const revalidate = 300;

type Props = { params: { match: string } };

// FA Cup rounds before the Third Round (Jan 2027) were never open for predictions: keep them out of search.
const FA_CUP_THIRD_ROUND_START = Date.parse('2027-01-01T00:00:00Z');
function isEarlyFaCupRound(competition?: string | null, kickoff?: string | null): boolean {
  if (competition !== 'FA Cup 2026/27' || !kickoff) return false;
  const hasTz = /(Z|[+-]\d{2}:?\d{2})$/.test(kickoff);
  const t = Date.parse(hasTz ? kickoff : kickoff.replace(' ', 'T') + 'Z');
  return !Number.isNaN(t) && t < FA_CUP_THIRD_ROUND_START;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const slug = params.match;

  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  );

  const { data: matches } = await supabase
    .from('matches')
    .select('id, home_team, away_team, competition, kickoff, home_score, away_score, status')
    .eq('slug', slug)
    .limit(1);

  const match = matches?.[0];
  const home = match?.home_team || '';
  const away = match?.away_team || '';

  if (!home || !away) return { title: 'Match Not Found | Flipseer', robots: 'noindex' };

  const competition = match?.competition?.replace(' 2026/27', '') || 'Football';
  const isCompleted = match?.status === 'completed';
  const resultStr = isCompleted && match?.home_score !== null
    ? ` | Result: ${match.home_score}-${match.away_score}`
    : '';

  const robotsDirective = isEarlyFaCupRound(match?.competition, match?.kickoff) ? 'noindex,follow' : 'index,follow';

  const kickoffDate = match?.kickoff
    ? new Date(match.kickoff).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
    : null;

  // Per-match preview card. The status in the URL changes when the match finishes,
  // so WhatsApp / X / Telegram re-fetch the card instead of showing a stale one.
  const ogImage = `https://flipseer.com/api/og/match?slug=${encodeURIComponent(slug)}&s=${encodeURIComponent(match?.status || 'upcoming')}`;

  const title = `${home} vs ${away} Prediction | ${competition} | Flipseer`;
  const desc = isCompleted
    ? `${home} ${match?.home_score}-${match?.away_score} ${away}${resultStr}. See what Flipseer fans predicted before kickoff. Build your own football reputation. Free.`
    : `Predict ${home} vs ${away}${kickoffDate ? ` on ${kickoffDate}` : ''} before kickoff. Lock your ${competition} prediction permanently. Build your football reputation on Flipseer. Free. No betting.`;

  return {
    title,
    description: desc,
    keywords: `${home} vs ${away} prediction, ${home} ${away} ${competition}, ${home} vs ${away} forecast, football prediction`,
    alternates: {
      canonical: `https://flipseer.com/matches/${slug}`,
    },
    robots: robotsDirective,
    openGraph: {
      title,
      description: desc,
      url: `https://flipseer.com/matches/${slug}`,
      images: [{ url: ogImage, width: 1200, height: 630, alt: `${home} vs ${away} — Flipseer` }],
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description: desc,
      images: [ogImage],
    },
  };
}

export default async function MatchPage({ params }: Props) {
  const slug = params.match;

  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  );

  const { data: matches } = await supabase
    .from('matches')
    .select('*')
    .eq('slug', slug)
    .limit(1);

  const match = matches?.[0] || null;

  // Real 404 (was a 200 page saying 'not found' = soft 404 in Google)
  if (!match) notFound();

  const home = match.home_team;
  const away = match.away_team;
  const competition = match?.competition?.replace(' 2026/27', '') || 'Football';

  let predictions: any[] = [];
  let communityStats = { home: 0, draw: 0, away: 0, total: 0 };

  const { data: preds } = await supabase
    .from('predictions')
    .select('predicted_outcome, confidence_pct, predicted_home_score, predicted_away_score, profiles(username, country, total_points)')
    .eq('match_id', match.id)
    .order('confidence_pct', { ascending: false })
    .limit(10);

  predictions = preds || [];

  const { data: allPreds } = await supabase
    .from('predictions')
    .select('predicted_outcome')
    .eq('match_id', match.id);

  (allPreds || []).forEach((p: any) => {
    communityStats[p.predicted_outcome as 'home' | 'draw' | 'away']++;
    communityStats.total++;
  });

  const isCompleted = match.status === 'completed';
  const homePct = communityStats.total > 0 ? Math.round((communityStats.home / communityStats.total) * 100) : 0;
  const drawPct = communityStats.total > 0 ? Math.round((communityStats.draw / communityStats.total) * 100) : 0;
  const awayPct = communityStats.total > 0 ? Math.round((communityStats.away / communityStats.total) * 100) : 0;

  let h2hMatches: any[] = [];
  const { data: h2hData } = await supabase
    .from('matches')
    .select('home_team, away_team, home_score, away_score, kickoff, home_team_logo, away_team_logo')
    .eq('status', 'completed')
    .neq('id', match.id)
    .or(
      `and(home_team.eq.${home},away_team.eq.${away}),and(home_team.eq.${away},away_team.eq.${home})`
    )
    .order('kickoff', { ascending: false })
    .limit(5);
  h2hMatches = h2hData || [];

  // Next matches to predict (same competition first, then any competition).
  // Shown as the "predict the next match" card on finished/live pages and as
  // "More Upcoming Matches" on every page (internal linking).
  let relatedMatches: { slug: string; home_team: string; away_team: string; kickoff: string | null }[] = [];
  const recentCutoff = new Date(Date.now() - 3 * 3600 * 1000).toISOString().replace('T', ' ').slice(0, 19);

  if (match.competition) {
    const { data: related } = await supabase
      .from('matches')
      .select('slug, home_team, away_team, kickoff')
      .eq('competition', match.competition)
      .neq('slug', slug)
      .not('slug', 'is', null)
      .in('status', ['upcoming', 'live'])
      .gte('kickoff', recentCutoff)
      .order('kickoff', { ascending: true })
      .limit(6);
    relatedMatches = related || [];
  }

  if (relatedMatches.length === 0) {
    const { data: relatedAny } = await supabase
      .from('matches')
      .select('slug, home_team, away_team, kickoff')
      .neq('slug', slug)
      .not('slug', 'is', null)
      .in('status', ['upcoming', 'live'])
      .gte('kickoff', recentCutoff)
      .order('kickoff', { ascending: true })
      .limit(6);
    relatedMatches = relatedAny || [];
  }

  const kickoffUtc = match.kickoff
    ? (match.kickoff.endsWith('Z') ? match.kickoff : match.kickoff.replace(' ', 'T') + 'Z')
    : null;

  const competitionMeta: Record<string, { tz: string; country: string; orgUrl: string; seasonStart: string }> = {
    'Liga 1':   { tz: '+07:00', country: 'Indonesia', orgUrl: 'https://flipseer.com/indonesia',      seasonStart: '2026-08-01' },
    'ISL':      { tz: '+05:30', country: 'India',     orgUrl: 'https://flipseer.com/indian-super-league',         seasonStart: '2026-09-01' },
    'EPL':      { tz: '+00:00', country: 'England',   orgUrl: 'https://flipseer.com/premier-league',         seasonStart: '2026-08-16' },
    'UCL':      { tz: '+01:00', country: 'Europe',    orgUrl: 'https://flipseer.com/ucl',         seasonStart: '2026-09-16' },
    'Ghana PL': { tz: '+00:00', country: 'Ghana',     orgUrl: 'https://flipseer.com/ghana-premier-league',    seasonStart: '2026-10-01' },
    'FA Cup':   { tz: '+00:00', country: 'England',   orgUrl: 'https://flipseer.com/fa-cup',                  seasonStart: '2026-08-01' },
  };
  const meta = competitionMeta[competition] || { tz: '+00:00', country: 'International', orgUrl: 'https://flipseer.com', seasonStart: '2026-08-01' };

  // kickoff is stored in UTC, so keep the Z. (Swapping Z for a local offset without converting
  // moved the start time by the offset, e.g. Liga 1 by 7 hours.)
  const startDate = kickoffUtc;

  const eventStatus = isCompleted
    ? 'https://schema.org/EventCompleted'
    : 'https://schema.org/EventScheduled';

  const tournamentUrls: Record<string, string> = {
    'Liga 1':   'https://flipseer.com/indonesia',
    'ISL':      'https://flipseer.com/indian-super-league',
    'EPL':      'https://flipseer.com/premier-league',
    'UCL':      'https://flipseer.com/ucl',
    'Ghana PL': 'https://flipseer.com/ghana-premier-league',
    'FA Cup':   'https://flipseer.com/fa-cup',
  };

  const jsonLd: any = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'SportsEvent',
        '@id': `https://flipseer.com/matches/${slug}#event`,
        'name': `${home} vs ${away}`,
        'alternateName': `${home} vs ${away} Prediction — ${competition}`,
        'url': `https://flipseer.com/matches/${slug}`,
        ...(startDate && {
          'startDate': startDate,
          'endDate': startDate,
        }),
        'eventStatus': eventStatus,
        'eventAttendanceMode': 'https://schema.org/OfflineEventAttendanceMode',
        'sport': 'Football',
        'image': [
          match.home_team_logo || 'https://flipseer.com/og-image.png',
          'https://flipseer.com/og-image.png',
        ],
        'description': isCompleted
          ? `${home} ${match.home_score}-${match.away_score} ${away}. ${communityStats.total} Flipseer users predicted this ${competition} match.`
          : `Predict ${home} vs ${away} in ${competition} before kickoff. Lock your call permanently on Flipseer. Free. No betting.`,
        'location': {
          '@type': 'Place',
          'name': `${competition} — ${meta.country}`,
          'address': { '@type': 'PostalAddress', 'addressCountry': meta.country },
        },
        'organizer': {
          '@type': 'Organization',
          'name': competition,
          'url': meta.orgUrl,
        },
        'performer': [
          { '@type': 'SportsTeam', 'name': home, ...(match.home_team_logo && { 'image': match.home_team_logo }) },
          { '@type': 'SportsTeam', 'name': away, ...(match.away_team_logo && { 'image': match.away_team_logo }) },
        ],
        'homeTeam': {
          '@type': 'SportsTeam',
          'name': home,
          ...(match.home_team_logo && { 'logo': match.home_team_logo }),
        },
        'awayTeam': {
          '@type': 'SportsTeam',
          'name': away,
          ...(match.away_team_logo && { 'logo': match.away_team_logo }),
        },
        'superEvent': {
          '@type': 'SportsEvent',
          '@id': `${tournamentUrls[competition] || 'https://flipseer.com'}#tournament`,
          'name': competition,
          'url': tournamentUrls[competition] || 'https://flipseer.com',
          'startDate': meta.seasonStart,
          'endDate': '2027-05-31',
          'eventStatus': 'https://schema.org/EventScheduled',
          'location': {
            '@type': 'Place',
            'name': meta.country,
            'address': { '@type': 'PostalAddress', 'addressCountry': meta.country },
          },
        },
      },
      {
        '@type': 'DataFeed',
        '@id': `https://flipseer.com/matches/${slug}#predictions`,
        'name': `Flipseer Community Predictions — ${home} vs ${away}`,
        'url': `https://flipseer.com/matches/${slug}`,
        'provider': {
          '@type': 'Organization',
          'name': 'Flipseer',
          'url': 'https://flipseer.com',
          'description': 'Football prediction reputation platform. Permanent graded records for every fan.',
        },
        'about': { '@id': `https://flipseer.com/matches/${slug}#event` },
        ...(communityStats.total > 0 && {
          'dataFeedElement': [
            {
              '@type': 'DataFeedItem',
              'name': `${home} win`,
              'description': `${homePct}% of ${communityStats.total} Flipseer predictors backed ${home}`,
            },
            {
              '@type': 'DataFeedItem',
              'name': 'Draw',
              'description': `${drawPct}% predicted a draw`,
            },
            {
              '@type': 'DataFeedItem',
              'name': `${away} win`,
              'description': `${awayPct}% backed ${away}`,
            },
          ],
        }),
      },
    ],
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <div style={{ position: 'absolute', width: '1px', height: '1px', overflow: 'hidden', clip: 'rect(0,0,0,0)', whiteSpace: 'nowrap' }}>
        <h1>{home} vs {away} Prediction — {competition} | Flipseer</h1>
        {isCompleted ? (
          <p>Final result: {home} {match.home_score} - {match.away_score} {away}. {communityStats.total} Flipseer fans predicted this {competition} match. {homePct}% backed {home}, {drawPct}% predicted a draw, {awayPct}% backed {away}.</p>
        ) : (
          <p>Predict {home} vs {away} in {competition} before kickoff. {communityStats.total > 0 ? `${communityStats.total} predictions so far: ${homePct}% back ${home}, ${drawPct}% draw, ${awayPct}% back ${away}.` : 'Be the first to predict this match.'} Lock your prediction permanently on Flipseer. Free. No betting.</p>
        )}
        <ul>
          {predictions.slice(0, 5).map((p: any, i: number) => (
            <li key={i}>{p.profiles?.username || 'Forecaster'} ({p.profiles?.country || ''}): {p.predicted_outcome === 'home' ? home : p.predicted_outcome === 'away' ? away : 'Draw'} — {p.confidence_pct}% confidence{p.predicted_home_score !== null ? `, score: ${p.predicted_home_score}-${p.predicted_away_score}` : ''}</li>
          ))}
        </ul>
      </div>
      <MatchPageClient
        home={home}
        away={away}
        slug={slug}
        match={match}
        predictions={predictions}
        communityStats={communityStats}
        h2hMatches={h2hMatches}
        relatedMatches={relatedMatches}
      />
    </>
  );
}
