// app/api/cron/reengage/route.ts
// One-time "welcome back" email to past forecasters who have gone quiet.
//  - Only people who predicted before, have NOT unsubscribed, and were never sent this (reengage_sent)
//  - Skips anyone who predicted in the last 28 days (the weekly report already covers them)
//  - Default is a DRY RUN. Nothing is sent unless you add &send=1
//  - &test=1 sends ONE sample to contact@flipseer.com so you can see the real email
// Every email has a working unsubscribe link.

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
const MAX_PER_RUN = 40
const DAY = 24 * 3600 * 1000

const esc = (s: any) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c] as string))
const stamp = (ms: number) => new Date(ms).toISOString().slice(0, 19).replace('T', ' ')
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))

function fixturesBlock(fixtures: any[]): string {
  if (!fixtures.length) return ''
  const rows = fixtures.map((m) => {
    const d = new Date(String(m.kickoff).endsWith('Z') ? m.kickoff : String(m.kickoff).replace(' ', 'T') + 'Z')
    const when = d.toLocaleString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', hour12: false, timeZone: 'UTC' }) + ' UTC'
    const url = `https://flipseer.com/matches/${m.slug}?utm_source=email&utm_medium=reengage`
    return `<tr><td style="padding:10px 0;border-bottom:1px solid #1A3A1A;font-size:14px"><a href="${url}" style="color:white;text-decoration:none">${esc(m.home_team)} vs ${esc(m.away_team)}</a></td><td style="padding:10px 0;border-bottom:1px solid #1A3A1A;font-size:11px;color:#6B7280;text-align:right">${esc(when)}</td></tr>`
  }).join('')
  return `<div style="padding:24px 32px;border-top:1px solid #1A3A1A">
<p style="font-size:11px;color:#2E9E5E;font-weight:bold;letter-spacing:2px;margin:0 0 12px">OPEN FOR PICKS NOW</p>
<table width="100%" cellpadding="0" cellspacing="0">${rows}</table></div>`
}

function buildHtml(p: any, fixHtml: string, unsub: string): string {
  const preds = p.prediction_count ?? 0
  const acc = p.accuracy_pct != null ? `${Math.round(p.accuracy_pct)}%` : '-'
  const pts = p.total_points ?? 0
  const cell = (label: string, value: string) => `<td style="text-align:center;padding:12px 4px"><div style="font-size:24px;font-weight:bold;color:white">${value}</div><div style="font-size:11px;color:#6B7280;margin-top:4px">${label}</div></td>`
  return `<!DOCTYPE html><html><head><meta charset="utf-8"></head>
<body style="margin:0;padding:0;background:#0D1F0F;font-family:Arial,sans-serif">
<div style="max-width:600px;margin:0 auto;background:#0D1F0F;color:white">
<div style="background:linear-gradient(135deg,#0D2B14,#071A09);padding:28px 32px;text-align:center;border-bottom:2px solid #2E9E5E">
<div style="font-size:11px;color:#2E9E5E;font-weight:bold;letter-spacing:3px;margin-bottom:8px">BOXING DAY FOOTBALL</div>
<h1 style="font-family:Georgia,serif;font-size:24px;margin:0;color:white">@${esc(p.username)}, your record is still here</h1></div>
<div style="padding:24px 32px">
<p style="font-size:15px;color:#9CA3AF;line-height:1.7;margin:0 0 12px">Your Flipseer record never resets. Here is where you stand:</p>
<table width="100%" cellpadding="0" cellspacing="0"><tr>${cell('Predictions', String(preds))}${cell('Accuracy', acc)}${cell('Points', String(pts))}</tr></table>
<p style="font-size:15px;color:#9CA3AF;line-height:1.7;margin:12px 0 0">There is a full slate of matches over the holidays. Pick before kickoff and keep building it.</p>
</div>${fixHtml}
<div style="padding:8px 32px 28px;text-align:center"><a href="https://flipseer.com/predict?utm_source=email&utm_medium=reengage" style="display:inline-block;background:#2E9E5E;color:white;padding:14px 36px;border-radius:10px;text-decoration:none;font-size:15px;font-weight:bold">Make your picks →</a></div>
<div style="padding:24px 32px;text-align:center">
<div style="font-size:16px;font-weight:bold;color:#2E9E5E;margin-bottom:8px">⚽ FLIPSEER</div>
<p style="font-size:12px;color:#6B7280;margin:0 0 8px">Free forever · No betting · Pure football</p>
<p style="font-size:11px;color:#6B7280;margin:0">This is a one-off note. <a href="${unsub}" style="color:#9CA3AF">Unsubscribe</a></p>
</div></div></body></html>`
}

export async function GET(req: NextRequest) {
  const isCron = req.headers.get('authorization') === `Bearer ${process.env.CRON_SECRET}`
  const isManual = req.nextUrl.searchParams.get('secret') === process.env.CRON_SECRET
  if (!process.env.CRON_SECRET || (!isCron && !isManual)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }
  const sp = req.nextUrl.searchParams
  const test = sp.get('test') === '1'
  const send = sp.get('send') === '1' && !test

  const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!)
  const { Resend } = await import('resend')
  const resend = new Resend(process.env.RESEND_API_KEY)
  const now = Date.now()

  try {
    // Upcoming matches in the next 48h that have a page
    const { data: allFixtures } = await supabase
      .from('matches')
      .select('home_team, away_team, kickoff, slug, competition')
      .eq('status', 'upcoming')
      .in('competition', ENABLED)
      .not('slug', 'is', null)
      .gte('kickoff', stamp(now))
      .lte('kickoff', stamp(now + 2 * DAY))
      .order('kickoff', { ascending: true })
      .limit(40)
    // Mix leagues: at most 2 per competition, 6 in total, still in kickoff order
    const perComp: Record<string, number> = {}
    const picked = (allFixtures || []).filter((m: any) => {
      perComp[m.competition] = (perComp[m.competition] || 0) + 1
      return perComp[m.competition] <= 2
    }).slice(0, 6)
    const fixHtml = fixturesBlock(picked)
    const subject = 'Boxing Day football: your Flipseer record is waiting'

    if (test) {
      const sample = { username: 'sample', prediction_count: 12, accuracy_pct: 58, total_points: 340 }
      await resend.emails.send({
        from: 'Flipseer <noreply@flipseer.com>',
        to: 'contact@flipseer.com',
        subject: `[TEST] ${subject}`,
        html: buildHtml(sample, fixHtml, 'https://flipseer.com'),
      })
      return NextResponse.json({ ok: true, test: true, sentTo: 'contact@flipseer.com', fixtures: picked.length })
    }

    // Past forecasters
    const { data: profiles } = await supabase
      .from('profiles')
      .select('id, username, total_points, prediction_count, accuracy_pct, email_opt_out, reengage_sent')
      .gt('prediction_count', 0)
    const base = (profiles || []).filter((p: any) => !p.email_opt_out && !p.reengage_sent && p.username)

    // Exclude anyone active in the last 28 days
    const { data: recent } = await supabase
      .from('predictions')
      .select('user_id')
      .gte('created_at', new Date(now - 28 * DAY).toISOString())
      .limit(5000)
    const active = new Set((recent || []).map((r: any) => r.user_id as string))
    const eligible = base.filter((p: any) => !active.has(p.id))

    const emailMap = new Map<string, string>()
    for (let i = 0; i < eligible.length; i += 200) {
      const ids = eligible.slice(i, i + 200).map((p: any) => p.id)
      const { data: rows } = await supabase.rpc('get_active_user_emails', { user_ids: ids })
      for (const r of rows || []) emailMap.set(r.id, r.email)
    }

    let sent = 0, failed = 0, skipped = 0
    const preview: string[] = []

    for (const p of eligible) {
      if (sent >= MAX_PER_RUN) { skipped++; continue }
      const email = emailMap.get(p.id)
      if (!email) continue
      if (!send) { preview.push(p.username); sent++; continue }

      const unsub = unsubscribeUrl(p.id)
      try {
        await resend.emails.send({
          from: 'Flipseer <noreply@flipseer.com>',
          to: email,
          subject,
          html: buildHtml(p, fixHtml, unsub),
          headers: {
            'List-Unsubscribe': `<${unsub}>`,
            'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click',
          },
        })
        await supabase.from('profiles').update({ reengage_sent: true }).eq('id', p.id)
        sent++
      } catch (e: any) {
        failed++
        console.error('reengage failed:', e?.message)
      }
      await sleep(600)
    }

    return NextResponse.json({
      ok: true, mode: send ? 'SENT' : 'DRY RUN', sent, failed, leftForNextRun: skipped,
      eligible: eligible.length, fixtures: picked.length,
      preview: send ? undefined : preview,
    })
  } catch (e: any) {
    console.error('reengage error:', e?.message)
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}
