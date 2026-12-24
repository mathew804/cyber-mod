import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { ProfileClient } from '@/components/ProfileClient';
import { getCurrentUser } from '@/lib/auth';

export const metadata: Metadata = { title: 'Profile' };
export const dynamic = 'force-dynamic';

export default async function ProfilePage() {
  const user = await getCurrentUser();
  if (!user) redirect('/api/auth/guest');
  return <ProfileClient user={{ id: user.id, name: user.name, email: user.email, role: user.role, createdAt: user.created_at }} />;
}
