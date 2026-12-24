import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { SettingsClient } from '@/components/SettingsClient';
import { getCurrentUser } from '@/lib/auth';

export const metadata: Metadata = { title: 'Settings' };
export const dynamic = 'force-dynamic';

export default async function SettingsPage() {
  const user = await getCurrentUser();
  if (!user) redirect('/api/auth/guest');
  return (
    <SettingsClient
      user={{
        name: user.name,
        email: user.email,
        preferences: {
          daily_goal_lessons: user.preferences.daily_goal_lessons,
          default_agent: user.preferences.default_agent
        }
      }}
    />
  );
}
