// lib/unsub.ts
// Signed unsubscribe links. No login needed, and nobody can unsubscribe someone else.

import { createHmac, timingSafeEqual } from 'crypto'

const SITE = process.env.NEXT_PUBLIC_SITE_URL || 'https://flipseer.com'

function sign(userId: string): string {
  return createHmac('sha256', process.env.CRON_SECRET || '').update('unsub:' + userId).digest('hex').slice(0, 32)
}

export function unsubscribeUrl(userId: string): string {
  return `${SITE}/api/unsubscribe?u=${encodeURIComponent(userId)}&t=${sign(userId)}`
}

export function verifyUnsubscribe(userId: string, token: string): boolean {
  if (!process.env.CRON_SECRET || !userId || !token) return false
  const a = Buffer.from(sign(userId))
  const b = Buffer.from(token)
  return a.length === b.length && timingSafeEqual(a, b)
}
