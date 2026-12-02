import { createClient } from '@supabase/supabase-js';
import { redirect } from 'next/navigation';
import { cookies } from 'next/headers';
import { Metadata } from 'next';
import StudioClient from './StudioClient';

export const metadata: Metadata = {
  title: 'Creator Studio | Flipseer',
  description: 'Research matches, generate content and build your football reputation with AI-powered matchday briefs.',
  robots: 'noindex,follow',
};

export default async function StudioPage() {
  const cookieStore = cookies();

  // Use anon key with cookie-based auth for user session
  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      auth: {
        storage: {
          getItem: (key: string) => cookieStore.get(key)?.value ?? null,
          setItem: () => {},
          removeItem: () => {},
        },
      },
    }
  );

  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    redirect('/login?next=/studio');
  }

  // For data queries, use service role key
  const supabaseAdmin = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  );

  const { data: profile } = await supabaseAdmin
    .from('profiles')
    .select('username, total_points, country, prediction_count')
    .eq('id', user.id)
    .single();

  const startOfMonth = new Date();
  startOfMonth.setDate(1);
  startOfMonth.setHours(0, 0, 0, 0);

  const { data: briefs } = await supabaseAdmin
    .from('studio_briefs')
    .select('id, match_label, competition, created_at, credits_used')
    .eq('user_id', user.id)
    .gte('created_at', startOfMonth.toISOString())
    .order('created_at', { ascending: false });

  const creditsUsed = (briefs || []).reduce((sum: number, b: any) => sum + (b.credits_used || 1), 0);
  const creditsTotal = 10;

  const { data: matches } = await supabaseAdmin
    .from('matches')
    .select('id, home_team, away_team, competition, kickoff, slug')
    .in('status', ['upcoming', 'live'])
    .not('slug', 'is', null)
    .order('kickoff', { ascending: true })
    .limit(40);

  return (
    <StudioClient
      profile={profile}
      creditsUsed={creditsUsed}
      creditsTotal={creditsTotal}
      recentBriefs={briefs || []}
      matches={matches || []}
      userId={user.id}
    />
  );
}
