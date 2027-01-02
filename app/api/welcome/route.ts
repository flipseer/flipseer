import { NextRequest, NextResponse } from 'next/server';
import { rateLimit, LIMITS } from '@/lib/rate-limit';
export const runtime = 'nodejs';

const COUNTRY: { [key: string]: { name: string; flag: string } } = {
  'IN': { name: 'India', flag: '🇮🇳' },
  'ID': { name: 'Indonesia', flag: '🇮🇩' },
  'NG': { name: 'Nigeria', flag: '🇳🇬' },
  'BR': { name: 'Brazil', flag: '🇧🇷' },
  'AR': { name: 'Argentina', flag: '🇦🇷' },
  'MX': { name: 'Mexico', flag: '🇲🇽' },
  'US': { name: 'USA', flag: '🇺🇸' },
  'GB': { name: 'England', flag: '🏴󠁧󠁢󠁥󠁮󠁧󠁿' },
  'FR': { name: 'France', flag: '🇫🇷' },
  'DE': { name: 'Germany', flag: '🇩🇪' },
  'ES': { name: 'Spain', flag: '🇪🇸' },
  'PT': { name: 'Portugal', flag: '🇵🇹' },
  'NL': { name: 'Netherlands', flag: '🇳🇱' },
  'BE': { name: 'Belgium', flag: '🇧🇪' },
  'IT': { name: 'Italy', flag: '🇮🇹' },
  'GH': { name: 'Ghana', flag: '🇬🇭' },
  'ZA': { name: 'South Africa', flag: '🇿🇦' },
  'MA': { name: 'Morocco', flag: '🇲🇦' },
  'EG': { name: 'Egypt', flag: '🇪🇬' },
  'SN': { name: 'Senegal', flag: '🇸🇳' },
  'CI': { name: 'Ivory Coast', flag: '🇨🇮' },
  'CD': { name: 'DR Congo', flag: '🇨🇩' },
  'TN': { name: 'Tunisia', flag: '🇹🇳' },
  'DZ': { name: 'Algeria', flag: '🇩🇿' },
  'KE': { name: 'Kenya', flag: '🇰🇪' },
  'JP': { name: 'Japan', flag: '🇯🇵' },
  'KR': { name: 'South Korea', flag: '🇰🇷' },
  'AU': { name: 'Australia', flag: '🇦🇺' },
  'CA': { name: 'Canada', flag: '🇨🇦' },
  'CO': { name: 'Colombia', flag: '🇨🇴' },
  'UY': { name: 'Uruguay', flag: '🇺🇾' },
  'PY': { name: 'Paraguay', flag: '🇵🇾' },
  'CL': { name: 'Chile', flag: '🇨🇱' },
  'PE': { name: 'Peru', flag: '🇵🇪' },
  'HT': { name: 'Haiti', flag: '🇭🇹' },
  'SA': { name: 'Saudi Arabia', flag: '🇸🇦' },
  'AE': { name: 'UAE', flag: '🇦🇪' },
  'IQ': { name: 'Iraq', flag: '🇮🇶' },
  'IR': { name: 'Iran', flag: '🇮🇷' },
  'JO': { name: 'Jordan', flag: '🇯🇴' },
  'UZ': { name: 'Uzbekistan', flag: '🇺🇿' },
  'PK': { name: 'Pakistan', flag: '🇵🇰' },
  'BD': { name: 'Bangladesh', flag: '🇧🇩' },
  'LK': { name: 'Sri Lanka', flag: '🇱🇰' },
  'NP': { name: 'Nepal', flag: '🇳🇵' },
  'SG': { name: 'Singapore', flag: '🇸🇬' },
  'MY': { name: 'Malaysia', flag: '🇲🇾' },
  'PH': { name: 'Philippines', flag: '🇵🇭' },
  'TH': { name: 'Thailand', flag: '🇹🇭' },
  'VN': { name: 'Vietnam', flag: '🇻🇳' },
  'HR': { name: 'Croatia', flag: '🇭🇷' },
  'SE': { name: 'Sweden', flag: '🇸🇪' },
  'NO': { name: 'Norway', flag: '🇳🇴' },
  'CZ': { name: 'Czech Republic', flag: '🇨🇿' },
  'AT': { name: 'Austria', flag: '🇦🇹' },
  'CH': { name: 'Switzerland', flag: '🇨🇭' },
  'NZ': { name: 'New Zealand', flag: '🇳🇿' },
  'TR': { name: 'Turkey', flag: '🇹🇷' },
  'QA': { name: 'Qatar', flag: '🇶🇦' },
  'SC': { name: 'Scotland', flag: '🏴󠁧󠁢󠁳󠁣󠁴󠁿' },
};

export async function POST(req: NextRequest) {
  try {
    const ip = req.headers.get('x-forwarded-for')?.split(',')[0] || 'unknown';

    const limit = rateLimit(`welcome:${ip}`, LIMITS.WELCOME);
    if (!limit.success) {
      return NextResponse.json({ error: 'Too many requests' }, { status: 429 });
    }

    const body = await req.json();
    const email = String(body.email || '').trim();
    const username = String(body.username || '').trim();
    const country = String(body.country || '');

    // Basic validation. The username is placed inside HTML, so only safe characters are allowed.
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 200) {
      return NextResponse.json({ error: 'Invalid email' }, { status: 400 });
    }
    if (!/^[a-z0-9_]{3,40}$/.test(username)) {
      return NextResponse.json({ error: 'Invalid username' }, { status: 400 });
    }

    const { Resend } = await import('resend');
    const resend = new Resend(process.env.RESEND_API_KEY);

    const nation = COUNTRY[country];
    const year = new Date().getFullYear();

    await resend.emails.send({
      from: 'Flipseer <noreply@flipseer.com>',
      to: email,
      subject: `⚽ Welcome to Flipseer, @${username} — your football record starts now`,
      html: `
        <div style="background:#0D1F0F;padding:40px 32px;font-family:Arial,sans-serif;color:white;max-width:600px;margin:0 auto;border-radius:16px">

          <!-- HEADER -->
          <div style="text-align:center;margin-bottom:28px">
            <div style="font-size:48px;margin-bottom:12px">⚽</div>
            <h1 style="font-family:Georgia,serif;color:#2E9E5E;font-size:28px;margin:0 0 8px">Welcome, @${username}!</h1>
            <p style="color:#9CA3AF;font-size:15px;margin:0">Your permanent football reputation starts right now.</p>
          </div>

          <!-- NATION -->
          <div style="background:#0D2B14;border:1px solid #2E9E5E;border-radius:12px;padding:20px;margin-bottom:20px;text-align:center">
            <p style="color:#2E9E5E;font-size:11px;font-weight:bold;letter-spacing:2px;margin:0 0 8px">⚡ LIVE MATCHES EVERY WEEK</p>
            <p style="color:white;font-size:17px;font-weight:bold;margin:0 0 8px">
              ${nation ? `${nation.flag} You're representing ${nation.name}` : '🌍 Represent your nation'}
            </p>
            <p style="color:#6B7280;font-size:13px;margin:0">
              Pick your first match. It takes about 10 seconds.
            </p>
          </div>

          <!-- HOW IT WORKS -->
          <div style="margin-bottom:20px">
            <p style="color:#6B7280;font-size:11px;font-weight:bold;letter-spacing:2px;margin:0 0 12px">HOW IT WORKS</p>
            <table width="100%" cellpadding="0" cellspacing="0">
              ${[
                { icon: '🎯', title: 'Pick the outcome', desc: 'Home win, Draw, or Away win before kickoff' },
                { icon: '📊', title: 'Set your confidence', desc: 'How sure are you? 1-100%. Affects your points.' },
                { icon: '🔒', title: 'It locks forever', desc: 'Once the whistle blows — your call is permanent.' },
                { icon: '⚡', title: 'Earn points', desc: 'Correct calls earn points for you AND your nation.' },
              ].map(({ icon, title, desc }) => `
                <tr>
                  <td style="padding:8px 0;vertical-align:top;width:40px;font-size:22px">${icon}</td>
                  <td style="padding:8px 0 8px 8px;vertical-align:top;border-bottom:1px solid #1A3A1A">
                    <div style="color:white;font-weight:bold;font-size:14px;margin-bottom:2px">${title}</div>
                    <div style="color:#6B7280;font-size:12px">${desc}</div>
                  </td>
                </tr>
              `).join('')}
            </table>
          </div>

          <!-- CTA -->
          <a href="https://flipseer.com/predict?utm_source=welcome_email&utm_medium=email&utm_campaign=signup"
            style="display:block;background:#1A7A4A;color:white;padding:18px;border-radius:10px;text-align:center;text-decoration:none;font-weight:bold;font-size:17px;margin-bottom:12px;box-shadow:0 0 20px rgba(46,158,94,0.3)">
            ⚽ Make Your First Prediction →
          </a>

          <a href="https://flipseer.com/groups?utm_source=welcome_email&utm_medium=email&utm_campaign=groups"
            style="display:block;background:rgba(245,158,11,0.08);color:#F59E0B;padding:14px;border-radius:10px;text-align:center;text-decoration:none;font-weight:bold;font-size:15px;margin-bottom:20px;border:1px solid rgba(245,158,11,0.3)">
            🏆 Challenge Your Friends →
          </a>

          <!-- WHERE -->
          <div style="background:#0D2B14;border:1px solid #1A3A1A;border-radius:12px;padding:16px;margin-bottom:20px">
            <p style="color:#6B7280;font-size:10px;font-weight:bold;letter-spacing:2px;margin:0 0 12px">ONE PERMANENT RECORD ACROSS EVERY COMPETITION</p>
            <table width="100%" cellpadding="0" cellspacing="0">
              <tr>
                <td style="text-align:center;padding:4px">
                  <div style="font-size:20px">🏴󠁧󠁢󠁥󠁮󠁧󠁿</div>
                  <div style="color:#8B5CF6;font-size:11px;font-weight:bold">Premier League</div>
                </td>
                <td style="text-align:center;padding:4px">
                  <div style="font-size:20px">⭐</div>
                  <div style="color:#F59E0B;font-size:11px;font-weight:bold">Champions League</div>
                </td>
                <td style="text-align:center;padding:4px">
                  <div style="font-size:20px">🏆</div>
                  <div style="color:#2E9E5E;font-size:11px;font-weight:bold">FA Cup</div>
                </td>
                <td style="text-align:center;padding:4px">
                  <div style="font-size:20px">🌍</div>
                  <div style="color:#9CA3AF;font-size:11px;font-weight:bold">And more</div>
                </td>
              </tr>
            </table>
            <p style="color:#4B5563;font-size:11px;text-align:center;margin:12px 0 0">Free. No betting. Your record is yours forever.</p>
          </div>

          <!-- FOOTER -->
          <div style="border-top:1px solid #1A3A1A;padding-top:16px;text-align:center">
            <p style="color:#4B5563;font-size:11px;margin:0">
              © ${year} Flipseer · Pure football reputation. No betting. Ever.<br/>
              <a href="https://flipseer.com" style="color:#2E9E5E;text-decoration:none">flipseer.com</a>
              &nbsp;·&nbsp;
              <a href="https://flipseer.com/profile" style="color:#6B7280;text-decoration:none">Your profile</a>
              &nbsp;·&nbsp;
              <a href="https://flipseer.com/nations" style="color:#6B7280;text-decoration:none">Nation Battle</a>
              &nbsp;·&nbsp;
              <a href="https://t.me/flipseer" style="color:#6B7280;text-decoration:none">Telegram</a>
            </p>
          </div>

        </div>
      `,
    });

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error('Welcome email error:', error);
    return NextResponse.json({ error: 'Could not send welcome email' }, { status: 500 });
  }
}
