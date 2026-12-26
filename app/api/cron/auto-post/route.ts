// app/api/cron/auto-post/route.ts
// Called by match processor after each match completes — posts result to X + Facebook
import { createClient } from '@supabase/supabase-js'
import { NextRequest, NextResponse } from 'next/server'
export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'
export const maxDuration = 60

const COMP_HASHTAGS: Record<string, string> = {
  'EPL 2026/27':      '#PremierLeague #Flipseer',
  'UCL 2026/27':      '#ChampionsLeague #Flipseer',
  'FA Cup 2026/27':   '#FACup #Flipseer',
  'Liga 1 2026/27':   '#Liga1 #Flipseer',
  'Ghana PL 2026/27': '#GhanaFootball #Flipseer',
  'ISL 2026/27':      '#ISL #IndianFootball #Flipseer',
  'NPFL 2026/27':     '#NPFL #Flipseer',
  'World Cup 2026':   '#WorldCup2026 #Flipseer',
}

const COMP_EMOJI: Record<string, string> = {
  'EPL 2026/27':      '🏴󠁧󠁢󠁥󠁮󠁧󠁿',
  'UCL 2026/27':      '⭐',
  'FA Cup 2026/27':   '🏆',
  'Liga 1 2026/27':   '🇮🇩',
  'Ghana PL 2026/27': '🇬🇭',
  'ISL 2026/27':      '🇮🇳',
  'NPFL 2026/27':     '🇳🇬',
  'World Cup 2026':   '🏆',
}

const TG_URL = 'https://t.me/flipseer'

const COMP_SHORT: Record<string, string> = {
  'EPL 2026/27': 'EPL',
  'UCL 2026/27': 'UCL',
  'FA Cup 2026/27': 'FA Cup',
  'Liga 1 2026/27': 'Liga 1',
  'Ghana PL 2026/27': 'Ghana PL',
  'ISL 2026/27': 'ISL',
  'NPFL 2026/27': 'NPFL',
  'World Cup 2026': 'World Cup',
}

// matches.kickoff is stored as UTC text 'YYYY-MM-DD HH:MM:SS' — compare in that format, not ISO 'T…Z'
function stamp(d: Date) {
  return d.toISOString().replace('T', ' ').slice(0, 19)
}

export async function GET(request: NextRequest) {
  // Auth: CRON_SECRET only (Authorization: Bearer, x-cron-secret header, or ?secret=).
  // x-vercel-cron-signature / user-agent checks are spoofable and are NOT trusted.
  const expected = process.env.CRON_SECRET
  const authHeader = request.headers.get('authorization')
  const provided =
    (authHeader?.startsWith('Bearer ') ? authHeader.slice(7) : null) ??
    request.headers.get('x-cron-secret') ??
    request.nextUrl.searchParams.get('secret')
  if (!expected || provided !== expected) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  )

  // Env var check
  const xApiKey = process.env.X_API_KEY || ''
  const xApiSecret = process.env.X_API_SECRET || ''
  const xAccessToken = process.env.X_ACCESS_TOKEN || ''
  const xAccessSecret = process.env.X_ACCESS_SECRET || ''
  const xOauth2Token = process.env.X_OAUTH2_TOKEN || ''
  const hasX = !!(xOauth2Token || (xApiKey && xApiSecret && xAccessToken && xAccessSecret))

  const envCheck = {
    has_api_key: !!xApiKey,
    has_api_secret: !!xApiSecret,
    has_access_token: !!xAccessToken,
    has_access_secret: !!xAccessSecret,
  }

  try {
    const matchId = request.nextUrl.searchParams.get('match_id')
    let query = supabase
      .from('matches')
      .select('id, slug, home_team, away_team, home_score, away_score, competition, round, is_upset')
      .eq('status', 'completed')
      .eq('results_processed', true)
      .eq('social_posted', false)

    if (matchId) {
      query = query.eq('id', matchId)
    } else {
      // Only recent matches (12h). Format must match the stored 'YYYY-MM-DD HH:MM:SS' text.
      query = query.gte('kickoff', stamp(new Date(Date.now() - 12 * 60 * 60 * 1000))).limit(3)
    }

    const { data: matches } = await query

    if (!matches || matches.length === 0) {
      return NextResponse.json({ posted: 0, message: 'No new matches to post', env_check: envCheck })
    }

    const posted = []

    for (const match of matches) {
      // All processed predictions for this match → "X of Y forecasters called it" + top call
      const { data: preds } = await supabase
        .from('predictions')
        .select('user_id, points_earned')
        .eq('match_id', match.id)
        .eq('prediction_processed', true)
        .order('points_earned', { ascending: false })

      const total = preds?.length || 0
      const called = (preds || []).filter((p: any) => (p.points_earned || 0) > 0).length
      const topPred = preds && preds.length > 0 ? preds[0] : null

      let topUsername = ''
      if (topPred?.user_id && (topPred.points_earned || 0) > 0) {
        const { data: profile } = await supabase
          .from('profiles')
          .select('username')
          .eq('id', topPred.user_id)
          .maybeSingle()
        topUsername = profile?.username || ''
      }

      // Next upcoming match in the same competition → the link people will click
      let nextLine = ''
      let linkUrl = match.slug ? `https://flipseer.com/matches/${match.slug}` : 'https://flipseer.com/predict'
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
          .maybeSingle()
        if (next?.slug) {
          const iso = next.kickoff.endsWith('Z') ? next.kickoff : next.kickoff.replace(' ', 'T') + 'Z'
          const when = new Date(iso).toLocaleString('en-GB', {
            day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', hour12: false, timeZone: 'UTC',
          })
          nextLine = `⚡ Next: ${next.home_team} vs ${next.away_team} · ${when} UTC\nLock your pick 👇\n`
          linkUrl = `https://flipseer.com/matches/${next.slug}`
        }
      } catch (_) {}

      const emoji = COMP_EMOJI[match.competition] || '⚽'
      const comp = COMP_SHORT[match.competition] || match.competition
      const hashtags = COMP_HASHTAGS[match.competition] || '#Flipseer'
      const score = `${match.home_score}-${match.away_score}`
      const upset = match.is_upset ? '\n🚨 UPSET RESULT!' : ''

      const statsLines =
        (total > 0 ? `🎯 ${called} of ${total} forecaster${total !== 1 ? 's' : ''} called it\n` : '') +
        (topUsername ? `🏅 Top call: @${topUsername} +${topPred?.points_earned} pts\n` : '')

      let postText =
        `${emoji} FULL TIME · ${comp}\n${match.home_team} ${score} ${match.away_team}${upset}\n\n` +
        `${statsLines}${statsLines ? '\n' : ''}` +
        `${nextLine}${linkUrl}\n` +
        `📢 Live alerts: ${TG_URL}\n\n${hashtags}`

      // X counts any link as 23 chars; drop hashtags first if the post is still too long
      const xLen = postText.replace(/https?:\/\/\S+/g, 'x'.repeat(23)).length
      if (xLen > 280) postText = postText.replace(`\n\n${hashtags}`, '')
      // still too long: drop the stats lines first, the match link and Telegram link always stay
      if (postText.replace(/https?:\/\/\S+/g, 'x'.repeat(23)).length > 280 && statsLines) {
        postText = postText.replace(statsLines, '')
      }

      let xPosted = false
      let xError = ''
      let fbPosted = false

      // POST TO X using OAuth 2.0 user access token
      if (hasX) {
        try {
          const token = xOauth2Token || xAccessToken
          const xRes = await fetch('https://api.twitter.com/2/tweets', {
            method: 'POST',
            headers: {
              'Authorization': `Bearer ${token}`,
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({ text: postText }),
          })
          const xResponseText = await xRes.text()
          xPosted = xRes.ok
          if (!xRes.ok) {
            xError = `${xRes.status}: ${xResponseText}`
          }
        } catch (e: any) {
          xError = `Exception: ${e.message}`
        }
      }

      // POST TO FACEBOOK
      if (process.env.FACEBOOK_PAGE_ID && process.env.FACEBOOK_PAGE_TOKEN) {
        try {
          const fbRes = await fetch(
            `https://graph.facebook.com/v19.0/${process.env.FACEBOOK_PAGE_ID}/feed`,
            {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                message: postText,
                access_token: process.env.FACEBOOK_PAGE_TOKEN,
              }),
            }
          )
          fbPosted = fbRes.ok
        } catch (e) {}
      }

      await supabase.from('matches').update({ social_posted: true }).eq('id', match.id)

      // Email admin with post text — ready to share
      try {
        const { Resend } = await import('resend')
        const resend = new Resend(process.env.RESEND_API_KEY)
        await resend.emails.send({
          from: 'Flipseer <noreply@flipseer.com>',
          to: 'contact@flipseer.com',
          subject: `⚽ ${match.home_team} ${score} ${match.away_team} — Share Now`,
          html: `<div style="font-family:Arial;padding:24px;background:#0D1F0F;color:white;max-width:600px">
            <p style="font-size:11px;color:#8B5CF6;font-weight:bold;letter-spacing:3px;margin-bottom:8px">FLIPSEER · MATCH RESULT</p>
            <h2 style="font-family:Georgia,serif;font-size:22px;margin:0 0 20px;color:white">${match.home_team} ${score} ${match.away_team}</h2>
            <div style="background:#0D2B14;padding:18px;border-radius:10px;white-space:pre-wrap;font-size:14px;color:white;border:1px solid #2E9E5E;line-height:1.7">
              ${postText.split('\n').join('<br/>')}
            </div>
            <p style="color:#4B5563;font-size:11px;margin-top:16px;text-align:center">flipseer.com · contact@flipseer.com</p>
          </div>`,
        })
      } catch (emailErr) {}

      posted.push({
        match: `${match.home_team} ${score} ${match.away_team}`,
        x: xPosted,
        x_error: xError || undefined,
        facebook: fbPosted,
      })
    }

    return NextResponse.json({ posted: posted.length, results: posted, env_check: envCheck })

  } catch (err: any) {
    return NextResponse.json({ error: err.message, env_check: envCheck }, { status: 500 })
  }
}
