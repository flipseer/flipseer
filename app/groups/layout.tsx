import type { Metadata } from 'next'

// /groups is a signed-in page (it sends signed-out visitors to /auth), so keep it out of search.
// This layout also covers /groups/join/[code], /groups/invite/[code] and /groups/[id].
export const metadata: Metadata = {
  title: 'Private Leagues | Flipseer',
  description: 'Create a private football prediction league for your friends on Flipseer. Free forever. No betting.',
  robots: { index: false, follow: true },
}

export default function GroupsLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>
}
