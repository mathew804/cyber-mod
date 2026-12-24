import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { DashboardClient } from '@/components/DashboardClient';
import { getCurrentUser } from '@/lib/auth';

export const metadata: Metadata = { title: 'Dashboard' };
export const dynamic = 'force-dynamic';

export default async function DashboardPage() {
  const user = await getCurrentUser();
  if (!user) redirect('/api/auth/guest');
  const firstName = user.name.trim().split(/\s+/)[0] || 'Defender';
  return <DashboardClient firstName={firstName} dailyGoal={user.preferences.daily_goal_lessons} defaultAgent={user.preferences.default_agent} />;
}
