import { redirect } from 'next/navigation';
import { getCurrentUser } from '@/lib/auth';
import { isSafeRedirectPath } from '@/lib/session';

export const dynamic = 'force-dynamic';

/** The login page is not used: visitors go straight into the app as a guest. */
export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const params = await searchParams;
  const next = isSafeRedirectPath(params.next) ? params.next : '/dashboard';
  const user = await getCurrentUser();
  if (user) redirect(next);
  redirect(`/api/auth/guest?next=${encodeURIComponent(next)}`);
}
