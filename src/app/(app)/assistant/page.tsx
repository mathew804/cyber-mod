import { Suspense } from 'react';
import type { Metadata } from 'next';
import { Spinner } from '@/components/ui';
import { AssistantClient } from '@/components/AssistantClient';
import { getCurrentUser } from '@/lib/auth';

export const metadata: Metadata = { title: 'AI Assistant' };
export const dynamic = 'force-dynamic';

export default async function AssistantPage() {
  const user = await getCurrentUser();
  return (
    <Suspense
      fallback={
        <div className="flex h-[calc(100dvh-4rem)] items-center justify-center">
          <Spinner className="h-6 w-6" />
        </div>
      }
    >
      <AssistantClient defaultAgent={user?.preferences.default_agent ?? 'auto'} />
    </Suspense>
  );
}
