import { Metadata } from 'next';
import StudioClient from './StudioClient';

export const metadata: Metadata = {
  title: 'Creator Studio | Flipseer',
  description: 'Research matches, generate content and build your football reputation with AI-powered matchday briefs.',
  robots: 'noindex,follow',
};

export default function StudioPage() {
  return <StudioClient />;
}
