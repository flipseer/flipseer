import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'
export const revalidate = 0
export const fetchCache = 'force-no-store'

const rateLimitMap = new Map<string, { count: number; reset: number }>()

function checkRateLimit(ip: string): boolean {
  const now = Date.now()
  const entry = rateLimitMap.get(ip)
  if (!entry || now > entry.reset) {
    rateLimitMap.set(ip, { count: 1, reset: now + 60000 })
    return true
  }
  if (entry.count >= 10) return false
  entry.count++
  return true
}

export async function GET(request: NextRequest) {
  const ip = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'unknown'
  if (!checkRateLimit(ip)) {
    return NextResponse.json({ live: [] }, { status: 429, headers: { 'Cache-Control': 'no-store' } })
  }

  // Never let Next.js or the CDN reuse an old database answer
  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { global: { fetch: (url: any, init: any) => fetch(url, { ...init, cache: 'no-store' }) } }
  )

  // Only matches currently live or locked, and only if they kicked off in the last 4 hours.
  // A row stuck in 'locked' from an earlier day must never show as live.
  const since = new Date(Date.now() - 4 * 60 * 60 * 1000).toISOString()
  const { data: matches } = await supabase
    .from('matches')
    .select('id, api_id, home_team, away_team, home_score, away_score, status, competition, kickoff')
    .in('status', ['live', 'locked'])
    .gte('kickoff', since)

  const live = (matches || []).map((m: any) => ({
    id: m.api_id,
    api_id: m.api_id,
    status: '1H',
    elapsed: null,
    home: m.home_team,
    away: m.away_team,
    home_score: m.home_score ?? 0,
    away_score: m.away_score ?? 0,
    competition: m.competition,
  }))

  return NextResponse.json({ live }, {
    headers: { 'Cache-Control': 'no-store' }
  })
}
