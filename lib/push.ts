// lib/push.ts
// Sends web-push notifications to specific users. Expired subscriptions are removed.

import webpush from 'web-push'
import type { SupabaseClient } from '@supabase/supabase-js'

export type PushPayload = {
  title: string
  body: string
  url?: string
  tag?: string
}

let configured = false
function configure(): boolean {
  if (configured) return true
  const pub = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY
  const priv = process.env.VAPID_PRIVATE_KEY
  const subject = process.env.VAPID_SUBJECT || 'mailto:hello@flipseer.com'
  if (!pub || !priv) return false
  webpush.setVapidDetails(subject, pub, priv)
  configured = true
  return true
}

function parseSub(raw: any): any | null {
  try {
    return typeof raw === 'string' ? JSON.parse(raw) : raw
  } catch {
    return null
  }
}

// perUser lets each user get their own text; falls back to `payload`
export async function sendPushToUsers(
  supabase: SupabaseClient,
  userIds: string[],
  payload: PushPayload,
  perUser?: (userId: string) => Partial<PushPayload> | undefined
): Promise<{ sent: number; failed: number; removed: number; skipped?: string }> {
  if (!userIds.length) return { sent: 0, failed: 0, removed: 0 }
  if (!configure()) return { sent: 0, failed: 0, removed: 0, skipped: 'VAPID env vars missing' }

  const { data: rows } = await supabase
    .from('push_subscriptions')
    .select('user_id, subscription')
    .in('user_id', userIds)

  let sent = 0, failed = 0, removed = 0
  const list = rows || []

  for (let i = 0; i < list.length; i += 10) {
    await Promise.all(list.slice(i, i + 10).map(async (row: any) => {
      const sub = parseSub(row.subscription)
      if (!sub?.endpoint) return
      const body = JSON.stringify({ ...payload, ...(perUser?.(row.user_id) || {}) })
      try {
        await webpush.sendNotification(sub, body, { TTL: 3600 })
        sent++
      } catch (e: any) {
        if (e?.statusCode === 404 || e?.statusCode === 410) {
          await supabase.from('push_subscriptions').delete().eq('user_id', row.user_id)
          removed++
        } else {
          failed++
          console.error('push error', e?.statusCode, e?.body?.slice?.(0, 120))
        }
      }
    }))
  }
  return { sent, failed, removed }
}
