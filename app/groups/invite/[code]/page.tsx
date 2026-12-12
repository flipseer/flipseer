import { redirect } from 'next/navigation';

// Old invite links (/groups/invite/CODE) forward to the join page.
export default async function InviteRedirect({ params }: { params: Promise<{ code: string }> | { code: string } }) {
  const { code } = await params;
  redirect('/groups/join/' + encodeURIComponent(code));
}
