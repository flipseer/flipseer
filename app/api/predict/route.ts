import { createClient } from '@supabase/supabase-js'
import { NextRequest, NextResponse } from 'next/server'
import { rateLimit, LIMITS } from '@/lib/rate-limit'

export const runtime = 'nodejs'

const DAILY_LIMIT_PER_LEAGUE = 10

// kickoff may be stored as '2026-11-03 20:00:00' (UTC, no offset) or with an offset
function kickoffMs(k: string) {
  const s = /([zZ]|[+-]\d{2}:?\d{2})$/.test(k) ? k : k.replace(' ', 'T') + 'Z'
  return new Date(s).getTime()
}

function validScore(v: any) {
  return v === null || v === undefined || (Number.isInteger(v) && v >= 0 && v <= 20)
}

export async function POST(request: NextRequest) {
  try {
    // ── Rate limit by IP ──
    const ip = request.headers.get('x-forwarded-for')?.split(',')[0] ||
               request.headers.get('x-real-ip') ||
               'unknown'

    const limit = rateLimit(`predict:${ip}`, LIMITS.PREDICTIONS)

    if (!limit.success) {
      return NextResponse.json(
        { error: 'Too many predictions. Please wait before trying again.' },
        {
          status: 429,
          headers: {
            'Retry-After': String(Math.ceil(limit.resetIn / 1000)),
            'X-RateLimit-Remaining': '0',
          }
        }
      )
    }

    const supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!
    )

    // ── Get authenticated user ──
    const authHeader = request.headers.get('authorization')
    if (!authHeader) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const token = authHeader.replace('Bearer ', '')
    const { data: { user }, error: authError } = await supabase.auth.getUser(token)

    if (authError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()
    const { match_id, predicted_outcome, predicted_home_score, predicted_away_score, confidence_pct } = body

    // ── Validate inputs ──
    if (!match_id || !predicted_outcome || !confidence_pct) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 })
    }

    if (!['home', 'away', 'draw'].includes(predicted_outcome)) {
      return NextResponse.json({ error: 'Invalid outcome' }, { status: 400 })
    }

    if (!Number.isInteger(confidence_pct) || confidence_pct < 1 || confidence_pct > 100) {
      return NextResponse.json({ error: 'Confidence must be a whole number from 1 to 100' }, { status: 400 })
    }

    if (!validScore(predicted_home_score) || !validScore(predicted_away_score)) {
      return NextResponse.json({ error: 'Scores must be whole numbers from 0 to 20' }, { status: 400 })
    }

    // ── Check match exists and get competition ──
    const { data: match, error: matchError } = await supabase
      .from('matches')
      .select('id, status, kickoff, competition')
      .eq('id', match_id)
      .single()

    if (matchError || !match) {
      return NextResponse.json({ error: 'Match not found' }, { status: 404 })
    }

    if (['locked', 'live', 'completed', 'cancelled'].includes(match.status)) {
      return NextResponse.json({ error: 'Predictions are locked for this match' }, { status: 400 })
    }

    if (kickoffMs(match.kickoff) <= Date.now()) {
      return NextResponse.json({ error: 'Match has already started' }, { status: 400 })
    }

    const scoreFields = {
      predicted_outcome,
      predicted_home_score: predicted_home_score ?? null,
      predicted_away_score: predicted_away_score ?? null,
      confidence_pct,
    }

    // ── Existing prediction? Changing a pick before kickoff is allowed and does not use the daily limit ──
    const { data: existing } = await supabase
      .from('predictions')
      .select('id')
      .eq('user_id', user.id)
      .eq('match_id', match_id)
      .maybeSingle()

    if (existing) {
      const { data: updatedPred, error: updError } = await supabase
        .from('predictions')
        .update(scoreFields) // created_at deliberately left alone
        .eq('id', existing.id)
        .eq('user_id', user.id)
        .select()
        .single()

      if (updError) throw updError

      return NextResponse.json({
        success: true,
        updated: true,
        prediction: updatedPred,
        competition: match.competition,
      })
    }

    // ── Check per-league daily limit (new predictions only) ──
    const todayStart = new Date()
    todayStart.setUTCHours(0, 0, 0, 0)

    const { count: leagueCount } = await supabase
      .from('predictions')
      .select('id', { count: 'exact', head: true })
      .eq('user_id', user.id)
      .gte('created_at', todayStart.toISOString())
      .in('match_id',
        // subquery: get match IDs for this competition
        (await supabase
          .from('matches')
          .select('id')
          .eq('competition', match.competition)
          .then(r => (r.data || []).map((m: any) => m.id)))
      )

    if ((leagueCount ?? 0) >= DAILY_LIMIT_PER_LEAGUE) {
      return NextResponse.json(
        {
          error: `Daily limit reached for ${match.competition}. You can make ${DAILY_LIMIT_PER_LEAGUE} predictions per league per day. Come back tomorrow!`,
          daily_limit: DAILY_LIMIT_PER_LEAGUE,
          competition: match.competition,
          used_today: leagueCount,
          resets_at: new Date(todayStart.getTime() + 24 * 60 * 60 * 1000).toISOString(),
        },
        { status: 429 }
      )
    }

    // ── Save prediction ──
    const { data: prediction, error: predError } = await supabase
      .from('predictions')
      .insert([{
        user_id: user.id,
        match_id,
        ...scoreFields,
        created_at: new Date().toISOString(),
      }])
      .select()
      .single()

    if (predError) {
      // 23505 = unique violation: a double-tap created it a moment earlier
      if ((predError as any).code === '23505') {
        return NextResponse.json({ error: 'You have already predicted this match' }, { status: 400 })
      }
      throw predError
    }

    const remainingToday = DAILY_LIMIT_PER_LEAGUE - ((leagueCount ?? 0) + 1)

    return NextResponse.json({
      success: true,
      updated: false,
      prediction,
      competition: match.competition,
      daily_limit: DAILY_LIMIT_PER_LEAGUE,
      used_today: (leagueCount ?? 0) + 1,
      remaining_today: remainingToday,
      ip_remaining: limit.remaining,
    })

  } catch (err: any) {
    console.error('predict error:', err?.message || err)
    return NextResponse.json({ error: 'Could not save your prediction. Please try again.' }, { status: 500 })
  }
}
