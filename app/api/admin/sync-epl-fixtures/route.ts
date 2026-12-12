// app/api/admin/sync-epl-fixtures/route.ts
// Syncs all EPL 2026/27 fixtures from API-Football
// Run once manually, then weekly via cron

import { createClient } from '@supabase/supabase-js'
import { NextRequest, NextResponse } from 'next/server'

export const dynamic = 'force-dynamic'
export const maxDuration = 60

export async function GET(request: NextRequest) {
  // Accept the secret as ?secret=... (manual runs) OR as "Authorization: Bearer ..." (Vercel cron)
  const secret = request.nextUrl.searchParams.get('secret')
  const authHeader = request.headers.get('authorization')
  const expected = process.env.CRON_SECRET
  const isAuthorized = !!expected && (secret === expected || authHeader === `Bearer ${expected}`)
  if (!isAuthorized) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  )

  const apiKey = process.env.API_FOOTBALL_KEY
  if (!apiKey) return NextResponse.json({ error: 'No API key' }, { status: 500 })

  const log: string[] = []
  let inserted = 0
  let updated = 0
  let skipped = 0
  let errors = 0

  try {
    // EPL = league 39, season 2026
    const res = await fetch(
      'https://v3.football.api-sports.io/fixtures?league=39&season=2026',
      {
        headers: { 'x-apisports-key': apiKey },
        cache: 'no-store',
      }
    )

    if (!res.ok) {
      return NextResponse.json({ error: 'API-Football error: ' + res.status }, { status: 500 })
    }

    const data = await res.json()
    const fixtures = data?.response || []
    log.push(`Fetched ${fixtures.length} EPL fixtures from API-Football`)

    if (fixtures.length === 0) {
      return NextResponse.json({ 
        ok: false, 
        log, 
        message: 'No EPL fixtures returned — season 2026 may not be available yet on API-Football' 
      })
    }

    for (const fixture of fixtures) {
      try {
        const apiId = fixture.fixture?.id
        const kickoff = fixture.fixture?.date
        const homeTeam = fixture.teams?.home?.name
        const awayTeam = fixture.teams?.away?.name
        const round = fixture.league?.round || 'Matchweek'
        const status = fixture.fixture?.status?.short

        if (!apiId || !kickoff || !homeTeam || !awayTeam) {
          errors++
          continue
        }

        // Map API status to our status
        const matchStatus = ['FT', 'AET', 'PEN'].includes(status) ? 'completed'
          : ['1H', 'HT', '2H', 'ET', 'P', 'BT'].includes(status) ? 'live'
          : new Date(kickoff) <= new Date() ? 'locked'
          : 'upcoming'

        const homeScore = fixture.goals?.home ?? null
        const awayScore = fixture.goals?.away ?? null
        const winner = homeScore !== null && awayScore !== null
          ? homeScore > awayScore ? 'home'
          : awayScore > homeScore ? 'away'
          : 'draw'
          : null

        // Check if already exists
        const { data: existing } = await supabase
          .from('matches')
          .select('id, kickoff, status')
          .eq('api_id', apiId)
          .single()

        if (existing) {
          // Keep kickoff times in sync (TV moves / reschedules) for matches that haven't started
          if (existing.status === 'upcoming' && existing.kickoff) {
            const k = String(existing.kickoff)
            const dbMs = /Z$|[+-]\d\d:\d\d$/.test(k) ? Date.parse(k) : Date.parse(k.replace(' ', 'T') + 'Z')
            const apiMs = Date.parse(kickoff)
            if (!isNaN(dbMs) && !isNaN(apiMs) && Math.abs(dbMs - apiMs) >= 60_000) {
              const { error: upErr } = await supabase.from('matches').update({ kickoff }).eq('id', existing.id)
              if (upErr) {
                log.push(`ERROR updating kickoff ${homeTeam} vs ${awayTeam}: ${upErr.message}`)
                errors++
              } else {
                updated++
                log.push(`Kickoff updated: ${homeTeam} vs ${awayTeam}`)
              }
              continue
            }
          }
          skipped++
          continue
        }

        // Insert new match
        const { error: insertErr } = await supabase.from('matches').insert({
          api_id: apiId,
          home_team: homeTeam,
          away_team: awayTeam,
          kickoff: kickoff,
          status: matchStatus,
          home_score: homeScore,
          away_score: awayScore,
          winner: winner,
          competition: 'EPL 2026/27',
          league: 'Premier League',
          season: '2026',
          round: round,
          results_processed: matchStatus === 'completed',
        })

        if (insertErr) {
          log.push(`ERROR inserting ${homeTeam} vs ${awayTeam}: ${insertErr.message}`)
          errors++
        } else {
          inserted++
        }
      } catch (e: any) {
        errors++
        log.push(`Exception: ${e.message}`)
      }
    }

    log.push(`Done: ${inserted} inserted, ${updated} kickoff-updated, ${skipped} skipped, ${errors} errors`)

    // Verify total EPL matches in DB
    const { count } = await supabase
      .from('matches')
      .select('*', { count: 'exact', head: true })
      .eq('competition', 'EPL 2026/27')

    log.push(`Total EPL matches in DB: ${count}`)

    return NextResponse.json({ ok: true, inserted, updated, skipped, errors, log })

  } catch (err: any) {
    return NextResponse.json({ ok: false, error: err.message, log }, { status: 500 })
  }
}
