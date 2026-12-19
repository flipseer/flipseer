// app/api/notify-result/route.ts
// Called by match-processor after a match is scored.
// One result push per user per day: it goes out when the user's LAST pick of the
// day has settled, and summarises all of that day's results.

import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { sendPushToUsers, recentlySent, utcStamp, slugify } from '@/lib/push'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const ENABLED = [
  'EPL 2026/27', 'UCL 2026/27', 'FA Cup 2026/27', 'Liga 1 2026/27',
  'NPFL 2026/27', 'Ghana PL 2026/27', 'ISL 2026/27',
]

function winnerOf(hs: number, as: number) {
  return hs > as ? 'home' : as > hs ? 'away' : 'draw'
}

export async function POST(req: NextRequest) {
  try {
    if (!process.env.CRON_SECRET || req.headers.get('x-cron-secret') !== process.env.CRON_SECRET) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await req.json()
    const matchId = Number(body.match_id)
    if (!matchId) return NextResponse.json({ error: 'match_id required' }, { status: 400 })

    const supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!
    )

    const { data: match } = await supabase
      .from('matches').select('id, competition').eq('id', matchId).single()
    if (!match) return NextResponse.json({ error: 'Match not found' }, { status: 404 })
    if (!ENABLED.includes(match.competition)) {
      return NextResponse.json({ success: true, message: 'Competition not enabled', sent: 0 })
    }

    // Users who picked this match
    const { data: thisPreds } = await supabase
      .from('predictions').select('user_id').eq('match_id', matchId).eq('prediction_processed', true)
    const users = Array.from(new Set((thisPreds || []).map((p: any) => p.user_id as string)))
    if (!users.length) return NextResponse.json({ success: true, message: 'No scored picks', sent: 0 })

    // At most one result push per user per 8 hours
    const recent = await recentlySent(supabase, users, 'results', 8)
    const targets = users.filter((u) => !recent.has(u))
    if (!targets.length) return NextResponse.json({ success: true, message: 'Already notified', sent: 0 })

    // "Their day": every match from 18h ago to 10h ahead
    const now = Date.now()
    const { data: dayMatches } = await supabase
      .from('matches')
      .select('id, home_team, away_team, home_score, away_score, status, competition')
      .in('competition', ENABLED)
      .gte('kickoff', utcStamp(now - 18 * 3600 * 1000))
      .lte('kickoff', utcStamp(now + 10 * 3600 * 1000))
    const mById = new Map<number, any>((dayMatches || []).map((m: any) => [m.id, m]))

    const { data: preds } = await supabase
      .from('predictions')
      .select('user_id, match_id, predicted_outcome, points_earned, prediction_processed')
      .in('user_id', targets)
      .in('match_id', Array.from(mById.keys()))

    const byUser = new Map<string, any[]>()
    for (const p of preds || []) {
      if (!byUser.has(p.user_id)) byUser.set(p.user_id, [])
      byUser.get(p.user_id)!.push(p)
    }

    const messages = new Map<string, { title: string; body: string; url: string }>()
    for (const [userId, list] of Array.from(byUser.entries())) {
      // Wait if any pick today is still to be played or scored
      const pending = list.some((p) => {
        const m = mById.get(p.match_id)
        return m && m.status !== 'completed' && m.status !== 'cancelled'
      })
      if (pending) continue

      const settled = list.filter((p) => mById.get(p.match_id)?.status === 'completed' && p.prediction_processed)
      if (!settled.length) continue

      let correct = 0, pts = 0
      for (const p of settled) {
        const m = mById.get(p.match_id)
        if (p.predicted_outcome === winnerOf(m.home_score ?? 0, m.away_score ?? 0)) correct++
        pts += p.points_earned ?? 0
      }

      if (settled.length === 1) {
        const m = mById.get(settled[0].match_id)
        messages.set(userId, {
          title: `${m.home_team} ${m.home_score ?? 0}–${m.away_score ?? 0} ${m.away_team}`,
          body: correct
            ? `You called it!${pts > 0 ? ` +${pts} pts.` : ''} Tap to see your record.`
            : "Not this time, but it's on your permanent record.",
          url: `/matches/${slugify(m.home_team)}-vs-${slugify(m.away_team)}`,
        })
      } else {
        messages.set(userId, {
          title: '🏆 Your results are in',
          body: `${correct} of ${settled.length} correct today${pts > 0 ? ` · +${pts} pts` : ''}. Tap to see your record.`,
          url: '/predict',
        })
      }
    }

    const result = await sendPushToUsers(
      supabase,
      Array.from(messages.keys()),
      { title: 'Flipseer', body: 'Your results are in.', tag: 'flipseer-results' },
      (userId) => messages.get(userId),
      'results'
    )
    return NextResponse.json({ success: true, ...result, waiting: targets.length - messages.size })
  } catch (e: any) {
    console.error('notify-result error:', e?.message)
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}
