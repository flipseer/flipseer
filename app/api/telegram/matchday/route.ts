import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

export const runtime = 'nodejs';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

const BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN!;
const CHANNEL = '@flipseer';
const MAX_POSTS_PER_RUN = 8;

function slugify(str: string) {
  return str
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

// Telegram HTML parse mode breaks on raw & < > in team names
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
  'FA Cup 2026/27': '🏆',
  'Liga 1 2026/27': '🇮🇩',
  'Ghana PL 2026/27': '🇬🇭',
  'ISL 2026/27': '🇮🇳',
  'NPFL 2026/27': '🇳🇬',
};

const COMP_SHORT: { [k: string]: string } = {
  'EPL 2026/27': 'EPL',
  'UCL 2026/27': 'UCL',
  'FA Cup 2026/27': 'FA Cup',
  'Liga 1 2026/27': 'Liga 1',
  'Ghana PL 2026/27': 'Ghana PL',
  'ISL 2026/27': 'ISL',
  'NPFL 2026/27': 'NPFL',
};

const BRAND_IMAGE = 'https://flipseer.com/og-image.png?v=2';

// Every matchday post goes out as the Flipseer brand image + caption (text, match link, button).
// If the photo send fails (or the caption is too long), fall back to a plain message.
async function sendTelegram(text: string, url: string) {
  const reply_markup = { inline_keyboard: [[{ text: '🔒 Lock my prediction', url }]] };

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
  // Auth: secret only. Never trust user-agent or x-vercel-* headers.
  const authHeader = req.headers.get('authorization');
  const secret = new URL(req.url).searchParams.get('secret');
  const expected = process.env.CRON_SECRET;
  const isAuthorized = !!expected && (authHeader === `Bearer ${expected}` || secret === expected);
  if (!isAuthorized) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const now = new Date();
  const windowStart = new Date(now.getTime() + 60 * 60 * 1000);
  const windowEnd   = new Date(now.getTime() + 240 * 60 * 1000);

  const { data: matches, error } = await supabase
    .from('matches')
    .select('id, home_team, away_team, kickoff, competition, slug, tg_prematch_posted')
    .eq('status', 'upcoming')
    .eq('tg_prematch_posted', false)
    .gte('kickoff', stamp(windowStart))
    .lte('kickoff', stamp(windowEnd))
    .order('kickoff', { ascending: true })
    .limit(MAX_POSTS_PER_RUN);

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  if (!matches || matches.length === 0) return NextResponse.json({ posted: 0 });

  const posted: number[] = [];

  for (const match of matches) {
    try {
      const { data: preds } = await supabase
        .from('predictions')
        .select('predicted_outcome')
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

      const utc = match.kickoff.endsWith('Z') ? match.kickoff : match.kickoff.replace(' ', 'T') + 'Z';
      const diffMs = new Date(utc).getTime() - now.getTime();
      const diffH  = Math.floor(diffMs / 3600000);
      const diffM  = Math.floor((diffMs % 3600000) / 60000);
      const timeStr = diffH > 0 ? `${diffH}h ${diffM}m` : `${diffM}m`;

      const flag = COMP_EMOJI[match.competition] || '⚽';
      const comp = COMP_SHORT[match.competition] || match.competition;
      // Use the real slug from the database; fall back to a generated one
      const slug = match.slug || (slugify(match.home_team) + '-vs-' + slugify(match.away_team));
      const url  = `https://flipseer.com/matches/${slug}`;

      const home = esc(match.home_team);
      const away = esc(match.away_team);

      let predLine = '';
      if (total > 0) {
        predLine = `\n🔮 <b>Community prediction</b> (${total} forecaster${total !== 1 ? 's' : ''})\n` +
          `🏠 ${home} Win — <b>${homePct}%</b>\n` +
          `🤝 Draw — <b>${drawPct}%</b>\n` +
          `✈️ ${away} Win — <b>${awayPct}%</b>\n\n` +
          `Are you with the crowd, or against it?`;
      } else {
        predLine = `\n🔮 No predictions yet — be the first to call it!`;
      }

      const text =
        `${flag} <b>${esc(comp)} · MATCHDAY</b>\n\n` +
        `⚽ <b>${home} vs ${away}</b>\n` +
        `⏱ Kicks off in <b>${timeStr}</b>${predLine}\n\n` +
        `🔗 <a href="${url}">flipseer.com/matches/${slug}</a>\n` +
        `🌐 <a href="https://flipseer.com">flipseer.com</a> · 📢 <a href="https://t.me/flipseer">t.me/flipseer</a>\n\n` +
        `<i>Free forever · No betting · Locks at kickoff</i>`;

      const result = await sendTelegram(text, url);

      if (result.ok) {
        await supabase
          .from('matches')
          .update({ tg_prematch_posted: true })
          .eq('id', match.id);
        posted.push(match.id);
      }
    } catch (_) {
      // one failed post must not block the rest
    }
  }

  return NextResponse.json({ posted: posted.length, match_ids: posted });
}
