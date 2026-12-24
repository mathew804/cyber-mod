import { Suspense } from 'react';
import type { Metadata } from 'next';
import { ToolsClient } from '@/components/ToolsClient';
import { Spinner } from '@/components/ui';

export const metadata: Metadata = { title: 'Tool Explorer' };

export default function ToolsPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[50vh] items-center justify-center">
          <Spinner className="h-6 w-6" />
        </div>
      }
    >
      <ToolsClient />
    </Suspense>
  );
}
