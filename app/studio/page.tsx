import { createClient } from '@/utils/supabase/server';
import { redirect } from 'next/navigation';
import { Metadata } from 'next';
import StudioClient from './StudioClient';

export const metadata: Metadata = {
  title: 'Creator Studio | Flipseer',
  description: 'Research matches, generate content and build your football reputation with AI-powered matchday briefs.',
  robots: 'noindex,follow',
};

export default async function StudioPage() {
  const supabase = createClient();

  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    redirect('/login?next=/studio');
  }

  // Fetch user profile + credits used this month
  const { data: profile } = await supabase
    .from('profiles')
    .select('username, total_points, country, prediction_count')
    .eq('id', user.id)
    .single();

  // Fetch briefs generated this billing month
  const startOfMonth = new Date();
  startOfMonth.setDate(1);
  startOfMonth.setHours(0, 0, 0, 0);

  const { data: briefs } = await supabase
    .from('studio_briefs')
    .select('id, match_label, competition, created_at, credits_used')
    .eq('user_id', user.id)
    .gte('created_at', startOfMonth.toISOString())
    .order('created_at', { ascending: false });

  const creditsUsed = (briefs || []).reduce((sum, b) => sum + (b.credits_used || 1), 0);
  const creditsTotal = 10;

  // Fetch upcoming matches for the generator
  const { data: matches } = await supabase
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
