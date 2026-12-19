// app/api/cron/weekly-report/route.ts
// Every Monday. One email per user per week, never more.
//  - Predicted in the last 7 days  -> personal report card (+ up to 2 improvement tips)
//  - Predicted in the last 28 days but not this week -> one short "what's on" note
//  - Anyone quieter than that gets nothing (no endless emailing of dormant users)
// Only users who have not unsubscribed. Every email has a working unsubscribe link.

import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { unsubscribeUrl } from '@/lib/unsub'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'
export const maxDuration = 60

const ENABLED = [
  'EPL 2026/27', 'UCL 2026/27', 'FA Cup 2026/27', 'Liga 1 2026/27',
  'NPFL 2026/27', 'Ghana PL 2026/27', 'ISL 2026/27',
]
const MAX_PER_RUN = 80
const DAY = 24 * 3600 * 1000

const esc = (s: any) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c] as string))
const stamp = (ms: number) => new Date(ms).toISOString().slice(0, 19).replace('T', ' ')
const winnerOf = (h: number, a: number) => (h > a ? 'home' : a > h ? 'away' : 'draw')
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))

type Row = {
  predicted_outcome: string; confidence_pct: number | null
  predicted_home_score: number | null; predicted_away_score: number | null
  points_earned: number | null; match: any
}

function buildTips(rows: Row[], drawRate: number): string[] {
  const tips: { w: number; t: string }[] = []
  const total = rows.length
  const correct = rows.filter((r) => r.predicted_outcome === winnerOf(r.match.home_score ?? 0, r.match.away_score ?? 0))

  const high = rows.filter((r) => (r.confidence_pct ?? 0) >= 80)
  if (high.length >= 2) {
    const hit = high.filter((r) => correct.includes(r)).length / high.length
    if (hit < 0.5) tips.push({ w: 5, t: `Your 80%+ confidence picks landed ${Math.round(hit * 100)}% of the time. On tight games, try 50–65% so a miss costs you less.` })
  }

  const draws = rows.filter((r) => r.predicted_outcome === 'draw').length
  if (total >= 4 && draws === 0 && drawRate >= 0.2) {
    tips.push({ w: 4, t: `You picked no draws this week, but ${Math.round(drawRate * 100)}% of matches ended level. Consider a draw when two sides are evenly matched.` })
  }

  const homePicks = rows.filter((r) => r.predicted_outcome === 'home')
  if (total >= 4 && homePicks.length / total >= 0.75) {
    tips.push({ w: 3, t: 'Most of your picks were home wins. Check the away form before locking in, because home advantage is not a guarantee.' })
  }

  const withScore = rows.filter((r) => r.predicted_home_score !== null && r.predicted_away_score !== null).length
  if (total >= 2 && withScore === 0) {
    tips.push({ w: 2, t: 'Add an exact score to your picks. A correct score earns a +55 point bonus.' })
  }

  if (total < 3) {
    tips.push({ w: 1, t: 'Pick 3 or more matches a week. A bigger record gives you a more reliable reputation.' })
  }

  return tips.sort((a, b) => b.w - a.w).slice(0, 2).map((x) => x.t)
}

function shell(inner: string, unsub: string): string {
  return `<!DOCTYPE html><html><head><meta charset="utf-8"></head>
<body style="margin:0;padding:0;background:#0D1F0F;font-family:Arial,sans-serif">
<div style="max-width:600px;margin:0 auto;background:#0D1F0F;color:white">
${inner}
<div style="padding:24px 32px;text-align:center">
<div style="font-size:16px;font-weight:bold;color:#2E9E5E;margin-bottom:8px">⚽ FLIPSEER</div>
<p style="font-size:12px;color:#6B7280;margin:0 0 8px">Free forever · No betting · Pure football</p>
<p style="font-size:11px;color:#6B7280;margin:0">One email a week. <a href="${unsub}" style="color:#9CA3AF">Unsubscribe</a></p>
</div></div></body></html>`
}

function fixturesBlock(fixtures: any[]): string {
  if (!fixtures.length) return ''
  const rows = fixtures.map((m) => {
    const d = new Date(String(m.kickoff).endsWith('Z') ? m.kickoff : String(m.kickoff).replace(' ', 'T') + 'Z')
    const ds = d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' })
    return `<tr><td style="padding:8px 0;border-bottom:1px solid #1A3A1A;font-size:13px;color:white">${esc(m.home_team)} vs ${esc(m.away_team)}</td><td style="padding:8px 0;border-bottom:1px solid #1A3A1A;font-size:11px;color:#6B7280;text-align:right">${ds}</td></tr>`
  }).join('')
  return `<div style="padding:24px 32px;border-top:1px solid #1A3A1A">
<p style="font-size:11px;color:#2E9E5E;font-weight:bold;letter-spacing:2px;margin:0 0 12px">COMING UP THIS WEEK</p>
<table width="100%" cellpadding="0" cellspacing="0">${rows}</table></div>`
}

export async function GET(req: NextRequest) {
  const isCron = req.headers.get('authorization') === `Bearer ${process.env.CRON_SECRET}`
  const isManual = req.nextUrl.searchParams.get('secret') === process.env.CRON_SECRET
  if (!process.env.CRON_SECRET || (!isCron && !isManual)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }
  const dryRun = req.nextUrl.searchParams.get('dry') === '1'

  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  )
  const { Resend } = await import('resend')
  const resend = new Resend(process.env.RESEND_API_KEY)
  const now = Date.now()

  try {
    // 1. Last 7 days of finished matches
    const { data: matches } = await supabase
      .from('matches')
      .select('id, home_team, away_team, home_score, away_score, competition')
      .eq('status', 'completed')
      .in('competition', ENABLED)
      .gte('kickoff', stamp(now - 7 * DAY))
      .lte('kickoff', stamp(now))
    const mById = new Map<number, any>((matches || []).map((m: any) => [m.id, m]))
    const drawRate = matches?.length
      ? matches.filter((m: any) => (m.home_score ?? 0) === (m.away_score ?? 0)).length / matches.length
      : 0

    // 2. Everyone's scored picks on those matches
    const { data: preds } = await supabase
      .from('predictions')
      .select('user_id, match_id, predicted_outcome, confidence_pct, predicted_home_score, predicted_away_score, points_earned, prediction_processed')
      .in('match_id', Array.from(mById.keys()))
      .eq('prediction_processed', true)
    const weekly = new Map<string, Row[]>()
    for (const p of preds || []) {
      const m = mById.get(p.match_id)
      if (!m) continue
      if (!weekly.has(p.user_id)) weekly.set(p.user_id, [])
      weekly.get(p.user_id)!.push({ ...p, match: m })
    }

    // 3. Lapsing users: predicted in the last 28 days, nothing finished this week
    const { data: recent } = await supabase
      .from('predictions')
      .select('user_id')
      .gte('created_at', new Date(now - 28 * DAY).toISOString())
      .limit(5000)
    const lapsing = Array.from(new Set((recent || []).map((r: any) => r.user_id as string)))
      .filter((id) => !weekly.has(id))

    const candidates = [...Array.from(weekly.keys()), ...lapsing]
    if (!candidates.length) return NextResponse.json({ ok: true, message: 'No one to email' })

    // 4. Profiles (opt-out respected) and emails
    const { data: profiles } = await supabase
      .from('profiles')
      .select('id, username, total_points, email_opt_out')
      .in('id', candidates)
    const eligible = (profiles || []).filter((p: any) => !p.email_opt_out)

    const emailMap = new Map<string, string>()
    for (let i = 0; i < eligible.length; i += 200) {
      const ids = eligible.slice(i, i + 200).map((p: any) => p.id)
      const { data: rows } = await supabase.rpc('get_active_user_emails', { user_ids: ids })
      for (const r of rows || []) emailMap.set(r.id, r.email)
    }

    // 5. Fixtures for the coming week
    const { data: fixtures } = await supabase
      .from('matches')
      .select('home_team, away_team, kickoff')
      .eq('status', 'upcoming')
      .in('competition', ENABLED)
      .gte('kickoff', stamp(now))
      .lte('kickoff', stamp(now + 7 * DAY))
      .order('kickoff', { ascending: true })
      .limit(5)
    const fixHtml = fixturesBlock(fixtures || [])

    let sent = 0, failed = 0, skipped = 0
    const preview: any[] = []

    for (const p of eligible) {
      if (sent >= MAX_PER_RUN) { skipped++; continue }
      const email = emailMap.get(p.id)
      if (!email) continue
      const unsub = unsubscribeUrl(p.id)
      const rows = weekly.get(p.id)

      let subject: string
      let html: string

      if (rows && rows.length) {
        const total = rows.length
        const correctRows = rows.filter((r) => r.predicted_outcome === winnerOf(r.match.home_score ?? 0, r.match.away_score ?? 0))
        const correct = correctRows.length
        const exact = rows.filter((r) => r.predicted_home_score === r.match.home_score && r.predicted_away_score === r.match.away_score).length
        const pts = rows.reduce((s, r) => s + (r.points_earned ?? 0), 0)
        const acc = Math.round((correct / total) * 100)
        const best = [...correctRows].sort((a, b) => (b.points_earned ?? 0) - (a.points_earned ?? 0))[0]
        const tips = buildTips(rows, drawRate)

        subject = `Your Flipseer week: ${correct} of ${total} correct`
        const tipsHtml = tips.length
          ? `<div style="padding:24px 32px;border-top:1px solid #1A3A1A"><p style="font-size:11px;color:#2E9E5E;font-weight:bold;letter-spacing:2px;margin:0 0 12px">HOW TO IMPROVE</p>${tips.map((t) => `<p style="font-size:14px;color:#9CA3AF;line-height:1.6;margin:0 0 10px">• ${esc(t)}</p>`).join('')}</div>`
          : ''
        const bestHtml = best
          ? `<p style="font-size:13px;color:#9CA3AF;margin:16px 0 0">Best call: <strong style="color:white">${esc(best.match.home_team)} ${best.match.home_score}–${best.match.away_score} ${esc(best.match.away_team)}</strong>${(best.points_earned ?? 0) > 0 ? ` (+${best.points_earned} pts)` : ''}</p>`
          : ''
        const cell = (label: string, value: string) => `<td style="text-align:center;padding:12px 4px"><div style="font-size:24px;font-weight:bold;color:white">${value}</div><div style="font-size:11px;color:#6B7280;margin-top:4px">${label}</div></td>`

        html = shell(`
<div style="background:linear-gradient(135deg,#0D2B14,#071A09);padding:28px 32px;text-align:center;border-bottom:2px solid #2E9E5E">
<div style="font-size:11px;color:#2E9E5E;font-weight:bold;letter-spacing:3px;margin-bottom:8px">YOUR WEEKLY REPORT CARD</div>
<h1 style="font-family:Georgia,serif;font-size:24px;margin:0;color:white">@${esc(p.username)}, here is your week</h1></div>
<div style="padding:24px 32px">
<table width="100%" cellpadding="0" cellspacing="0"><tr>
${cell('Matches picked', String(total))}${cell('Correct results', String(correct))}${cell('Accuracy', acc + '%')}${cell('Points', (pts >= 0 ? '+' : '') + pts)}
</tr></table>
${exact > 0 ? `<p style="font-size:13px;color:#F59E0B;margin:12px 0 0;text-align:center">🎯 ${exact} exact score${exact > 1 ? 's' : ''} nailed</p>` : ''}
${bestHtml}
<p style="font-size:12px;color:#6B7280;margin:16px 0 0">Total reputation points: <strong style="color:white">${p.total_points ?? 0}</strong></p>
</div>${tipsHtml}${fixHtml}
<div style="padding:8px 32px 28px;text-align:center"><a href="https://flipseer.com/predict?utm_source=email&utm_medium=weekly_report" style="display:inline-block;background:#2E9E5E;color:white;padding:14px 36px;border-radius:10px;text-decoration:none;font-size:15px;font-weight:bold">Make this week's picks →</a></div>`, unsub)
      } else {
        subject = 'New matches this week on Flipseer'
        html = shell(`
<div style="background:linear-gradient(135deg,#0D2B14,#071A09);padding:28px 32px;text-align:center;border-bottom:2px solid #2E9E5E">
<h1 style="font-family:Georgia,serif;font-size:22px;margin:0;color:white">Hi @${esc(p.username)}, fresh matches are open</h1></div>
<div style="padding:24px 32px"><p style="font-size:15px;color:#9CA3AF;line-height:1.7;margin:0">Your record is waiting. Pick a few matches before kickoff and see how you do.</p></div>
${fixHtml}
<div style="padding:8px 32px 28px;text-align:center"><a href="https://flipseer.com/predict?utm_source=email&utm_medium=weekly_nudge" style="display:inline-block;background:#2E9E5E;color:white;padding:14px 36px;border-radius:10px;text-decoration:none;font-size:15px;font-weight:bold">See open matches →</a></div>`, unsub)
      }

      if (dryRun) { preview.push({ username: p.username, subject }); sent++; continue }

      try {
        await resend.emails.send({
          from: 'Flipseer <noreply@flipseer.com>',
          to: email,
          subject,
          html,
          headers: {
            'List-Unsubscribe': `<${unsub}>`,
            'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click',
          },
        })
        sent++
      } catch (e: any) {
        failed++
        console.error('weekly email failed:', e?.message)
      }
      await sleep(600)
    }

    return NextResponse.json({ ok: true, dryRun, sent, failed, leftForNextRun: skipped, eligible: eligible.length, preview: dryRun ? preview : undefined })
  } catch (e: any) {
    console.error('weekly-report error:', e?.message)
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}
