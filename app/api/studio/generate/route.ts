import { createClient } from '@supabase/supabase-js';
import { NextRequest, NextResponse } from 'next/server';
import Anthropic from '@anthropic-ai/sdk';

const anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });
const CREDITS_PER_MONTH = 10;

export async function POST(req: NextRequest) {
  try {
    const authHeader = req.headers.get('authorization') || '';
    const token = authHeader.replace('Bearer ', '').trim();

    if (!token) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
    );

    const { data: { user } } = await supabase.auth.getUser(token);

    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const supabaseAdmin = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!
    );

    // Check credits used this month
    const startOfMonth = new Date();
    startOfMonth.setDate(1);
    startOfMonth.setHours(0, 0, 0, 0);

    const { data: briefs } = await supabaseAdmin
      .from('studio_briefs')
      .select('credits_used')
      .eq('user_id', user.id)
      .gte('created_at', startOfMonth.toISOString());

    const creditsUsed = (briefs || []).reduce((sum: number, b: any) => sum + (b.credits_used || 1), 0);

    if (creditsUsed >= CREDITS_PER_MONTH) {
      return NextResponse.json(
        { error: 'Monthly credit limit reached. Resets on the 1st.' },
        { status: 429 }
      );
    }

    const body = await req.json();
    const { matchId, homeTeam, awayTeam, competition, kickoff } = body;

    if (!homeTeam || !awayTeam || !competition) {
      return NextResponse.json({ error: 'Missing match details' }, { status: 400 });
    }

    const kickoffStr = kickoff
      ? new Date(kickoff).toLocaleDateString('en-GB', {
          weekday: 'short', day: 'numeric', month: 'short', year: 'numeric',
        })
      : 'upcoming';

    // Fetch community stats for context
    let communityContext = '';
    if (matchId) {
      const { data: preds } = await supabaseAdmin
        .from('predictions')
        .select('predicted_outcome')
        .eq('match_id', matchId);

      // Only surface community data when there are enough predictions to be meaningful
      if (preds && preds.length >= 10) {
        const home = preds.filter((p: any) => p.predicted_outcome === 'home').length;
        const draw = preds.filter((p: any) => p.predicted_outcome === 'draw').length;
        const away = preds.filter((p: any) => p.predicted_outcome === 'away').length;
        const total = preds.length;
        const homePct = Math.round(home / total * 100);
        const drawPct = Math.round(draw / total * 100);
        const awayPct = Math.round(away / total * 100);
        communityContext = `Flipseer community split (${total} predictions locked): ${homePct}% ${homeTeam} · ${drawPct}% Draw · ${awayPct}% ${awayTeam}.`;
      }
    }

    const prompt = `You are a sharp, opinionated football content creator with deep knowledge of ${competition}. Write three pieces of content for the match: ${homeTeam} vs ${awayTeam} (${competition}, ${kickoffStr}).

${communityContext ? `Real data: ${communityContext} Use the actual numbers if you reference the community — do not invent or round up percentages.` : 'No community prediction data available — do not mention community splits or percentages.'}

IMPORTANT: Only state facts you can reasonably know (team form, competition context, head-to-head history). Do not fabricate specific stats, scores, or records. If referencing the Flipseer community, use only the data provided above.

Return ONLY valid JSON in this exact format with no other text:
{
  "social": "A punchy Twitter/X thread starter (200-280 chars). Bold prediction with brief reasoning. 2-3 relevant hashtags. End with a call to action to lock predictions on Flipseer. If community data is available, cite the actual split with the real numbers.",
  "newsletter": "A sharp 150-word newsletter blurb. Headline line, 2 key angles or form observations, your prediction with reasoning. Professional but opinionated. Mention Flipseer at the end.",
  "brief": "A structured research brief with these sections — **Competition context** (1-2 lines), **Recent form** (2-3 lines per team), **Key factor** (1 angle that decides this match), **Verdict** (your call). Around 180 words total."
}

Be direct and take a position. Write like a credible analyst, not a robot. Keep claims grounded.`;

    const message = await anthropic.messages.create({
      model: 'claude-sonnet-4-6',
      max_tokens: 1200,
      messages: [{ role: 'user', content: prompt }],
    });

    const raw = message.content[0]?.type === 'text' ? message.content[0].text : '{}';

    let parsed: { social?: string; newsletter?: string; brief?: string } = {};
    try {
      const cleaned = raw.replace(/^```json\n?/, '').replace(/\n?```$/, '').trim();
      parsed = JSON.parse(cleaned);
    } catch {
      return NextResponse.json({ error: 'Failed to parse AI response' }, { status: 500 });
    }

    await supabaseAdmin.from('studio_briefs').insert({
      user_id: user.id,
      match_id: matchId || null,
      match_label: `${homeTeam} vs ${awayTeam}`,
      competition,
      brief: parsed.brief || '',
      social_hooks: parsed.social || '',
      newsletter: parsed.newsletter || '',
      credits_used: 1,
    });

    return NextResponse.json({
      social: parsed.social || '',
      newsletter: parsed.newsletter || '',
      brief: parsed.brief || '',
      creditsUsed: creditsUsed + 1,
      creditsTotal: CREDITS_PER_MONTH,
    });

  } catch (err: any) {
    console.error('Studio generate error:', err);
    return NextResponse.json({ error: 'Generation failed. Try again.' }, { status: 500 });
  }
}
