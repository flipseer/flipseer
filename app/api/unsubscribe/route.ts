// app/api/unsubscribe/route.ts
// Works from the email footer link (GET) and from mail apps' one-click button (POST).

import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { verifyUnsubscribe } from '@/lib/unsub'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

async function optOut(userId: string): Promise<boolean> {
  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  )
  const { error } = await supabase.from('profiles').update({ email_opt_out: true }).eq('id', userId)
  return !error
}

function page(title: string, text: string, status = 200) {
  const html = `<!DOCTYPE html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>${title} | Flipseer</title></head>
<body style="margin:0;background:#0D1F0F;color:white;font-family:Arial,sans-serif;display:flex;min-height:100vh;align-items:center;justify-content:center;padding:24px">
<div style="max-width:420px;text-align:center"><div style="font-size:40px;margin-bottom:12px">⚽</div>
<h1 style="font-size:22px;margin:0 0 10px">${title}</h1>
<p style="color:#9CA3AF;font-size:15px;line-height:1.6;margin:0 0 20px">${text}</p>
<a href="https://flipseer.com/predict" style="color:#2E9E5E;font-weight:bold;text-decoration:none">Back to Flipseer →</a></div></body></html>`
  return new NextResponse(html, { status, headers: { 'content-type': 'text/html; charset=utf-8' } })
}

export async function GET(req: NextRequest) {
  const u = req.nextUrl.searchParams.get('u') || ''
  const t = req.nextUrl.searchParams.get('t') || ''
  if (!verifyUnsubscribe(u, t)) return page('Link not valid', 'This unsubscribe link is invalid or expired.', 400)
  const ok = await optOut(u)
  return ok
    ? page("You're unsubscribed", 'You will no longer get emails from Flipseer. Your predictions and record are unaffected.')
    : page('Something went wrong', 'We could not process that. Please try again in a minute.', 500)
}

export async function POST(req: NextRequest) {
  const u = req.nextUrl.searchParams.get('u') || ''
  const t = req.nextUrl.searchParams.get('t') || ''
  if (!verifyUnsubscribe(u, t)) return NextResponse.json({ error: 'Invalid' }, { status: 400 })
  const ok = await optOut(u)
  return NextResponse.json({ ok }, { status: ok ? 200 : 500 })
}
