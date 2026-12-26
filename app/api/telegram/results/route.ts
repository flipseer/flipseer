import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

export const runtime = 'nodejs';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

const BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN!;
const CHANNEL = '@flipseer';

function slugify(str: string) {
  return str
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

// Telegram HTML parse mode breaks on raw & < > in names
function esc(str: string) {
  return String(str).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

// DB stores kickoff as UTC 'YYYY-MM-DD HH:MM:SS'
function stamp(d: Date) {
  return d.toISOString().replace('T', ' ').slice(0, 19);
}

const COMP_EMOJI: { [k: string]: string } = {
  'EPL 2026/27': '🏴󠁧󠁢󠁥󠁮󠁧󠁿',
  'UCL 2026/27': '⭐',
  'Liga 1 2026/27': '🇮🇩',
  'Ghana PL 2026/27': '🇬🇭',
  'ISL 2026/27': '🇮🇳',
};

const COMP_SHORT: { [k: string]: string } = {
  'EPL 2026/27': 'EPL',
  'UCL 2026/27': 'UCL',
  'Liga 1 2026/27': 'Liga 1',
  'Ghana PL 2026/27': 'Ghana PL',
  'ISL 2026/27': 'ISL',
};

// Only post results for active competitions — old/finished tournaments are excluded
const ACTIVE_COMPETITIONS = new Set([
  'EPL 2026/27',
  'UCL 2026/27',
  'Liga 1 2026/27',
  'Ghana PL 2026/27',
  'ISL 2026/27',
]);

const BRAND_IMAGE = 'https://flipseer.com/og-image.png?v=2';

// Every full-time post goes out as the Flipseer brand image + caption (text, match link, buttons).
// If the photo send fails (or the caption is too long), fall back to a plain message.
async function sendTelegram(text: string, buttons: { text: string; url: string }[]) {
  const reply_markup = { inline_keyboard: buttons.map((b) => [b]) };

  if (text.length <= 1000) {
    try {
      const res = await fetch(`https://api.telegram.org/bot${BOT_TOKEN}/sendPhoto`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          chat_id: CHANNEL,
          photo: BRAND_IMAGE,
          caption: text,
          parse_mode: 'HTML',
          reply_markup,
        }),
      });
      const data = await res.json();
      if (data.ok) return data;
    } catch (_) {}
  }

  const res = await fetch(`https://api.telegram.org/bot${BOT_TOKEN}/sendMessage`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      chat_id: CHANNEL,
      text,
      parse_mode: 'HTML',
      disable_web_page_preview: false,
      reply_markup,
    }),
  });
  return res.json();
}

export async function GET(req: NextRequest) {
  // Auth: CRON_SECRET only (x-cron-secret header, Authorization: Bearer, or ?secret=).
  // x-vercel-cron-signature / user-agent checks are spoofable and are NOT trusted.
  const expected = process.env.CRON_SECRET;
  const authHeader = req.headers.get('authorization');
  const provided =
    req.headers.get('x-cron-secret') ??
    (authHeader?.startsWith('Bearer ') ? authHeader.slice(7) : null) ??
    new URL(req.url).searchParams.get('secret');
  if (!expected || provided !== expected) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  // Only look at matches completed in the last 24 hours
  const since = stamp(new Date(Date.now() - 24 * 60 * 60 * 1000));

  const { data: matches, error } = await supabase
    .from('matches')
    .select('id, home_team, away_team, competition, home_score, away_score, tg_result_posted, kickoff, slug')
    .in('status', ['finished', 'completed'])
    .eq('tg_result_posted', false)
    .not('home_score', 'is', null)
    .not('away_score', 'is', null)
    .gte('kickoff', since)
    .order('kickoff', { ascending: true })
    .limit(10);

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  if (!matches || matches.length === 0) return NextResponse.json({ posted: 0 });

  const posted: number[] = [];
  const skipped: number[] = [];

  for (const match of matches) {
    // Skip competitions that are no longer active (e.g. World Cup 2026)
    if (!ACTIVE_COMPETITIONS.has(match.competition)) {
      // Mark as posted so it never fires again
      await supabase.from('matches').update({ tg_result_posted: true }).eq('id', match.id);
      skipped.push(match.id);
      continue;
    }

    try {
      const { data: preds } = await supabase
        .from('predictions')
        .select('predicted_outcome, points_earned, prediction_processed')
        .eq('match_id', match.id);

      const total = preds?.length || 0;
      let homeW = 0, draw = 0, awayW = 0;
      (preds || []).forEach((p: any) => {
        if (p.predicted_outcome === 'home') homeW++;
        else if (p.predicted_outcome === 'draw') draw++;
        else if (p.predicted_outcome === 'away') awayW++;
      });

      const homePct = total > 0 ? Math.round((homeW / total) * 100) : 0;
      const drawPct = total > 0 ? Math.round((draw  / total) * 100) : 0;
      const awayPct = total > 0 ? Math.round((awayW / total) * 100) : 0;

      const hs = match.home_score ?? 0;
      const as_ = match.away_score ?? 0;
      let actualResult = '';
      if (hs > as_)      actualResult = 'home';
      else if (as_ > hs) actualResult = 'away';
      else               actualResult = 'draw';

      const calledCount = actualResult === 'home' ? homeW : actualResult === 'away' ? awayW : draw;

      let communityCall = '';
      let communityPct = 0;
      if (homeW >= draw && homeW >= awayW) { communityCall = 'home'; communityPct = homePct; }
      else if (awayW >= draw)              { communityCall = 'away'; communityPct = awayPct; }
      else                                 { communityCall = 'draw'; communityPct = drawPct; }

      const home = esc(match.home_team);
      const away = esc(match.away_team);

      const calledIt = communityCall === actualResult;
      const callLabel = actualResult === 'home' ? `${home} Win` : actualResult === 'away' ? `${away} Win` : 'Draw';
      const communityLabel = communityCall === 'home' ? `${home} Win` : communityCall === 'away' ? `${away} Win` : 'Draw';

      const flag = COMP_EMOJI[match.competition] || '⚽';
      const comp = COMP_SHORT[match.competition] || match.competition;
      const slug = match.slug || (slugify(match.home_team) + '-vs-' + slugify(match.away_team));
      const url  = `https://flipseer.com/matches/${slug}`;

      let predLine = '';
      if (total > 0) {
        // With only 1-2 forecasters a "community" verdict is misleading, so skip it
        predLine =
          (total >= 3
            ? `\n🔮 <b>Community predicted:</b> ${communityLabel} (${communityPct}%)\n` +
              (calledIt ? `✅ <b>Community called it!</b>` : `❌ Community got it wrong`)
            : '') +
          `\n🎯 <b>${calledCount} of ${total}</b> forecaster${total !== 1 ? 's' : ''} called it`;
      }

      // Top scorer of the match (only once points have been processed)
      let topLine = '';
      try {
        const { data: top } = await supabase
          .from('predictions')
          .select('points_earned, profiles(username)')
          .eq('match_id', match.id)
          .gt('points_earned', 0)
          .order('points_earned', { ascending: false })
          .limit(1)
          .maybeSingle();
        const prof: any = top && (Array.isArray((top as any).profiles) ? (top as any).profiles[0] : (top as any).profiles);
        if (top && prof?.username) {
          topLine = `\n🏅 <b>Top call:</b> @${esc(prof.username)} +${(top as any).points_earned} pts`;
        }
      } catch (_) {}

      // Next match in the same competition — gives readers something to do now
      let nextLine = '';
      const buttons: { text: string; url: string }[] = [];
      try {
        const { data: next } = await supabase
          .from('matches')
          .select('home_team, away_team, kickoff, slug')
          .eq('competition', match.competition)
          .eq('status', 'upcoming')
          .not('slug', 'is', null)
          .gte('kickoff', stamp(new Date()))
          .order('kickoff', { ascending: true })
          .limit(1)
          .maybeSingle();
        if (next?.slug) {
          const koIso = next.kickoff.endsWith('Z') ? next.kickoff : next.kickoff.replace(' ', 'T') + 'Z';
          const when = new Date(koIso).toLocaleString('en-GB', {
            day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', hour12: false, timeZone: 'UTC',
          });
          nextLine = `\n\n⚡ <b>Next up:</b> ${esc(next.home_team)} vs ${esc(next.away_team)} · ${when} UTC\nLock your pick before kickoff.`;
          buttons.push({
            text: `⚡ Predict ${next.home_team} vs ${next.away_team}`,
            url: `https://flipseer.com/matches/${next.slug}`,
          });
        }
      } catch (_) {}

      buttons.push({ text: '👀 See who called it', url });

      const text =
        `${flag} <b>FULL TIME · ${esc(comp)}</b>\n\n` +
        `⚽ <b>${home} ${hs} – ${as_} ${away}</b>\n` +
        `🏁 Result: <b>${callLabel}</b>${predLine}${topLine}${nextLine}\n\n` +
        `🔗 <a href="${url}">flipseer.com/matches/${slug}</a>\n` +
        `🌐 <a href="https://flipseer.com">flipseer.com</a> · 📢 <a href="https://t.me/flipseer">t.me/flipseer</a>\n\n` +
        `<i>#Flipseer #${comp.replace(/\s/g, '')} #Football</i>`;

      const result = await sendTelegram(text, buttons);

      if (result.ok) {
        await supabase.from('matches').update({ tg_result_posted: true }).eq('id', match.id);
        posted.push(match.id);
      }
    } catch (_) {
      // one failed post must not block the rest
    }
  }

  return NextResponse.json({ posted: posted.length, match_ids: posted, skipped });
}
