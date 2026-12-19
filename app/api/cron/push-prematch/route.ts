// app/api/cron/push-prematch/route.ts
// Runs every 10 minutes. One "matchday" push per user per day: sent about an hour
// before the user's first pick of the day, listing all their picks for the day.

import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { sendPushToUsers, recentlySent, utcStamp, slugify } from '@/lib/push'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'
export const maxDuration = 60

const ENABLED = [
  'EPL 2026/27', 'UCL 2026/27', 'FA Cup 2026/27', 'Liga 1 2026/27',
  'NPFL 2026/27', 'Ghana PL 2026/27', 'ISL 2026/27',
]

export async function GET(req: NextRequest) {
  const isCron = req.headers.get('authorization') === `Bearer ${process.env.CRON_SECRET}`
  const isManual = req.nextUrl.searchParams.get('secret') === process.env.CRON_SECRET
  if (!process.env.CRON_SECRET || (!isCron && !isManual)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  )
  const now = Date.now()

  // 1. Matches starting in 45-75 minutes trigger the push
  const { data: trigger, error } = await supabase
    .from('matches')
    .select('id')
    .eq('status', 'upcoming')
    .in('competition', ENABLED)
    .gte('kickoff', utcStamp(now + 45 * 60 * 1000))
    .lte('kickoff', utcStamp(now + 75 * 60 * 1000))
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  if (!trigger?.length) return NextResponse.json({ ok: true, message: 'No matches in window' })

  const { data: trigPreds } = await supabase
    .from('predictions').select('user_id').in('match_id', trigger.map((m: any) => m.id))
  const candidates = Array.from(new Set((trigPreds || []).map((p: any) => p.user_id as string)))
  if (!candidates.length) return NextResponse.json({ ok: true, message: 'No picks on these matches' })

  // 2. One matchday push per user per 10 hours
  const recent = await recentlySent(supabase, candidates, 'matchday', 10)
  const users = candidates.filter((u) => !recent.has(u))
  if (!users.length) return NextResponse.json({ ok: true, message: 'Already notified' })

  // 3. The user's whole day: all their picks on matches in the next 14 hours
  const { data: dayMatches } = await supabase
    .from('matches')
    .select('id, home_team, away_team, kickoff')
    .eq('status', 'upcoming')
    .in('competition', ENABLED)
    .gte('kickoff', utcStamp(now))
    .lte('kickoff', utcStamp(now + 14 * 3600 * 1000))
    .order('kickoff', { ascending: true })
  const mById = new Map<number, any>((dayMatches || []).map((m: any) => [m.id, m]))

  const { data: preds } = await supabase
    .from('predictions')
    .select('user_id, match_id, predicted_outcome')
    .in('user_id', users)
    .in('match_id', Array.from(mById.keys()))

  const byUser = new Map<string, any[]>()
  for (const p of preds || []) {
    if (!byUser.has(p.user_id)) byUser.set(p.user_id, [])
    byUser.get(p.user_id)!.push(p)
  }

  const messages = new Map<string, { title: string; body: string; url: string }>()
  for (const [userId, list] of Array.from(byUser.entries())) {
    const picks = list
      .map((p) => ({ p, m: mById.get(p.match_id) }))
      .filter((x) => x.m)
      .sort((a, b) => String(a.m.kickoff).localeCompare(String(b.m.kickoff)))
    if (!picks.length) continue

    if (picks.length === 1) {
      const { p, m } = picks[0]
      const pickText = p.predicted_outcome === 'home' ? `${m.home_team} win`
        : p.predicted_outcome === 'away' ? `${m.away_team} win` : 'a draw'
      messages.set(userId, {
        title: `⚽ ${m.home_team} vs ${m.away_team}`,
        body: `Kicks off in about 1 hour. You picked ${pickText}.`,
        url: `/matches/${slugify(m.home_team)}-vs-${slugify(m.away_team)}`,
      })
    } else {
      const names = picks.slice(0, 2).map((x) => `${x.m.home_team} v ${x.m.away_team}`).join(', ')
      const more = picks.length > 2 ? ` +${picks.length - 2} more` : ''
      messages.set(userId, {
        title: `⚽ ${picks.length} of your matches today`,
        body: `${names}${more}. First kickoff in about 1 hour.`,
        url: '/predict',
      })
    }
  }

  const result = await sendPushToUsers(
    supabase,
    Array.from(messages.keys()),
    { title: 'Flipseer', body: 'Your match starts soon.', tag: 'flipseer-matchday' },
    (userId) => messages.get(userId),
    'matchday'
  )
  return NextResponse.json({ ok: true, users: messages.size, ...result })
}
