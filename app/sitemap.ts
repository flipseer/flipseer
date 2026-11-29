import { MetadataRoute } from 'next'
import { createClient } from '@supabase/supabase-js'

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
)

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = 'https://flipseer.com'

  const staticPages: MetadataRoute.Sitemap = [
    { url: `${base}/`,                     priority: 1.0,  changeFrequency: 'daily'  },
    { url: `${base}/leaderboard`,          priority: 0.9,  changeFrequency: 'daily'  },
    { url: `${base}/predict`,              priority: 0.9,  changeFrequency: 'daily'  },
    { url: `${base}/premier-league`,       priority: 0.85, changeFrequency: 'daily'  },
    { url: `${base}/ucl`,                  priority: 0.85, changeFrequency: 'daily'  },
    { url: `${base}/indian-super-league`,  priority: 0.8,  changeFrequency: 'daily'  },
    { url: `${base}/nations`,              priority: 0.8,  changeFrequency: 'weekly' },
    { url: `${base}/ghana-premier-league`, priority: 0.75, changeFrequency: 'daily'  },
    { url: `${base}/track-record`,         priority: 0.8,  changeFrequency: 'daily'  },
  ]

  async function fetchMatchBatch(from: number, to: number) {
    const { data } = await supabase
      .from('matches')
      .select('slug, kickoff, status, prediction_count, updated_at')
      .not('slug', 'is', null)
      .order('kickoff', { ascending: false })
      .range(from, to)
    return data ?? []
  }

  const [batch1, batch2] = await Promise.all([
    fetchMatchBatch(0, 499),
    fetchMatchBatch(500, 999),
  ])

  const allMatches = [...batch1, ...batch2]
  const now = new Date()

  const matchPages: MetadataRoute.Sitemap = allMatches
    .filter((m) => {
      if (!m.slug || m.slug.trim() === '') return false
      if (m.status === 'upcoming' || m.status === 'live') return true
      if (m.status === 'completed' && m.prediction_count > 0) return true
      return false
    })
    .map((m) => {
      // Use updated_at if available — that's when the row actually changed (score came in, status flipped)
      // Fall back to kickoff for upcoming matches, then now
      const lastModified = m.updated_at
        ? new Date(m.updated_at)
        : m.kickoff
        ? new Date(m.kickoff)
        : now

      // Upcoming with predictions = higher value page (social proof exists)
      const hasActivity = (m.prediction_count ?? 0) > 0
      const priority =
        m.status === 'completed' ? (hasActivity ? 0.7 : 0.6) :
        m.status === 'live'      ? 0.95 :
        hasActivity              ? 0.85 : 0.75

      return {
        url: `${base}/matches/${m.slug}`,
        lastModified,
        changeFrequency: (
          m.status === 'completed' ? 'monthly' :
          m.status === 'live'      ? 'hourly'  : 'daily'
        ) as 'monthly' | 'hourly' | 'daily',
        priority,
      }
    })

  const { data: profiles } = await supabase
    .from('profiles')
    .select('username, updated_at')
    .gt('prediction_count', 2)
    .not('username', 'is', null)
    .order('total_points', { ascending: false })
    .limit(500)

  const profilePages: MetadataRoute.Sitemap = (profiles ?? [])
    .filter((p) => p.username)
    .map((p) => ({
      url: `${base}/u/${p.username}`,
      lastModified: p.updated_at ? new Date(p.updated_at) : now,
      changeFrequency: 'weekly' as const,
      priority: 0.7,
    }))

  return [...staticPages, ...matchPages, ...profilePages]
}
