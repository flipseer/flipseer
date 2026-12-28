import { MetadataRoute } from 'next'
import { createClient } from '@supabase/supabase-js'

export const revalidate = 3600

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = 'https://flipseer.com'
  const now = new Date()

  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  )

  const staticPages: MetadataRoute.Sitemap = [
    { url: `${base}/`,                     priority: 1.0,  changeFrequency: 'daily'  },
    { url: `${base}/leaderboard`,          priority: 0.9,  changeFrequency: 'daily'  },
    { url: `${base}/predict`,              priority: 0.9,  changeFrequency: 'daily'  },
    { url: `${base}/matches`,              priority: 0.9,  changeFrequency: 'daily'  },
    { url: `${base}/results`,              priority: 0.8,  changeFrequency: 'daily'  },
    { url: `${base}/premier-league`,       priority: 0.85, changeFrequency: 'daily'  },
    { url: `${base}/ucl`,                  priority: 0.85, changeFrequency: 'daily'  },
    { url: `${base}/fa-cup`,               priority: 0.85, changeFrequency: 'daily'  },
    { url: `${base}/indian-super-league`,  priority: 0.8,  changeFrequency: 'daily'  },
    { url: `${base}/indonesia`,            priority: 0.8,  changeFrequency: 'daily'  },
    { url: `${base}/india`,                priority: 0.75, changeFrequency: 'daily'  },
    { url: `${base}/argentina`,            priority: 0.6,  changeFrequency: 'weekly' },
    { url: `${base}/afcon`,                priority: 0.7,  changeFrequency: 'weekly' },
    { url: `${base}/asian-cup-2027`,       priority: 0.7,  changeFrequency: 'weekly' },
    { url: `${base}/nations`,              priority: 0.8,  changeFrequency: 'weekly' },
    { url: `${base}/ghana-premier-league`, priority: 0.75, changeFrequency: 'daily'  },
    { url: `${base}/track-record`,         priority: 0.8,  changeFrequency: 'daily'  },
  ].map((p) => ({ ...p, lastModified: now })) as MetadataRoute.Sitemap

  // Only matches worth crawling: last 14 days of results + everything in the next 14 days.
  // (The full archive stays reachable by links; listing ~1,700 thin pages made Google ignore the sitemap.)
  const stamp = (ms: number) => new Date(ms).toISOString().slice(0, 19).replace('T', ' ')
  const DAY = 24 * 60 * 60 * 1000
  const from = stamp(Date.now() - 14 * DAY)
  const to = stamp(Date.now() + 14 * DAY)

  type MatchRow = {
    slug: string | null
    competition: string | null
    kickoff: string | null
    status: string | null
    updated_at: string | null
  }
  const allMatches: MatchRow[] = []
  const PAGE = 1000
  for (let page = 0; page < 5; page++) {
    const { data, error } = await supabase
      .from('matches')
      .select('slug, competition, kickoff, status, updated_at')
      .not('slug', 'is', null)
      .gte('kickoff', from)
      .lte('kickoff', to)
      .order('kickoff', { ascending: false })
      .order('slug', { ascending: true })
      .range(page * PAGE, page * PAGE + PAGE - 1)
    if (error || !data) break
    allMatches.push(...(data as MatchRow[]))
    if (data.length < PAGE) break
  }

  // FA Cup rounds before the Third Round (Jan 2027) were never open for predictions: leave them out.
  const FA_CUP_THIRD_ROUND_START = Date.parse('2027-01-01T00:00:00Z')
  const isEarlyFaCupRound = (m: MatchRow) => {
    if (m.competition !== 'FA Cup 2026/27' || !m.kickoff) return false
    const hasTz = /(Z|[+-]\d{2}:?\d{2})$/.test(m.kickoff)
    const t = Date.parse(hasTz ? m.kickoff : m.kickoff.replace(' ', 'T') + 'Z')
    return !Number.isNaN(t) && t < FA_CUP_THIRD_ROUND_START
  }

  const seen = new Set<string>()
  const matchPages: MetadataRoute.Sitemap = []
  for (const m of allMatches) {
    const slug = m.slug?.trim()
    if (!slug || seen.has(slug) || isEarlyFaCupRound(m)) continue
    seen.add(slug)

    const lastModified = m.updated_at
      ? new Date(m.updated_at)
      : m.kickoff
      ? new Date(m.kickoff)
      : now

    const priority =
      m.status === 'live' ? 0.95 :
      m.status === 'upcoming' ? 0.8 : 0.7

    matchPages.push({
      url: `${base}/matches/${slug}`,
      lastModified,
      changeFrequency:
        m.status === 'completed' ? 'weekly' :
        m.status === 'live' ? 'hourly' : 'daily',
      priority,
    })
  }

  // Top predictors only (3+ predictions).
  // NOTE: profiles has no updated_at column; selecting it made this query fail silently.
  const { data: profiles } = await supabase
    .from('profiles')
    .select('username')
    .not('username', 'is', null)
    .gte('prediction_count', 3)
    .order('total_points', { ascending: false })
    .limit(100)

  const profilePages: MetadataRoute.Sitemap = (profiles ?? [])
    .filter((p) => p.username)
    .map((p) => ({
      url: `${base}/u/${encodeURIComponent(p.username as string)}`,
      lastModified: now,
      changeFrequency: 'weekly' as const,
      priority: 0.7,
    }))

  return [...staticPages, ...matchPages, ...profilePages]
}
