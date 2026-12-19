// lib/push.ts
// Sends web-push notifications to specific users. Expired subscriptions are removed.
// Every successful send can be logged to push_log so we never over-notify.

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

// matches.kickoff is stored as UTC 'YYYY-MM-DD HH:MM:SS'
export function utcStamp(ms: number): string {
  return new Date(ms).toISOString().slice(0, 19).replace('T', ' ')
}

export function slugify(s: string): string {
  return s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
}

// Users who already got a push of this kind within the last `hours`
export async function recentlySent(
  supabase: SupabaseClient,
  userIds: string[],
  kind: string,
  hours: number
): Promise<Set<string>> {
  if (!userIds.length) return new Set()
  const since = new Date(Date.now() - hours * 3600 * 1000).toISOString()
  const { data } = await supabase
    .from('push_log')
    .select('user_id')
    .eq('kind', kind)
    .gte('sent_at', since)
    .in('user_id', userIds)
  return new Set((data || []).map((r: any) => r.user_id as string))
}

// perUser lets each user get their own text. logKind records each successful send.
export async function sendPushToUsers(
  supabase: SupabaseClient,
  userIds: string[],
  payload: PushPayload,
  perUser?: (userId: string) => Partial<PushPayload> | undefined,
  logKind?: string
): Promise<{ sent: number; failed: number; removed: number; skipped?: string }> {
  if (!userIds.length) return { sent: 0, failed: 0, removed: 0 }
  if (!configure()) return { sent: 0, failed: 0, removed: 0, skipped: 'VAPID env vars missing' }

  const { data: rows } = await supabase
    .from('push_subscriptions')
    .select('user_id, subscription')
    .in('user_id', userIds)

  let failed = 0, removed = 0
  const sentIds: string[] = []
  const list = rows || []

  for (let i = 0; i < list.length; i += 10) {
    await Promise.all(list.slice(i, i + 10).map(async (row: any) => {
      const sub = parseSub(row.subscription)
      if (!sub?.endpoint) return
      const body = JSON.stringify({ ...payload, ...(perUser?.(row.user_id) || {}) })
      try {
        await webpush.sendNotification(sub, body, { TTL: 3600 })
        sentIds.push(row.user_id)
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

  if (logKind && sentIds.length) {
    await supabase.from('push_log').insert(sentIds.map((id) => ({ user_id: id, kind: logKind })))
  }
  return { sent: sentIds.length, failed, removed }
}
