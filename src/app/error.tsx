'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { AlertTriangle, RotateCcw } from 'lucide-react';
import { Logo } from '@/components/Logo';
import { Button, buttonClass } from '@/components/ui';

export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error('[cybermod] unexpected UI error:', error.message);
  }, [error]);

  return (
    <div className="flex min-h-screen flex-col items-center justify-center px-5 py-16 text-center">
      <Logo />
      <div className="mt-8 flex h-14 w-14 items-center justify-center rounded-2xl border border-rose-400/25 bg-rose-500/10">
        <AlertTriangle className="h-6 w-6 text-rose-300" aria-hidden="true" />
      </div>
      <h1 className="mt-5 font-display text-2xl font-semibold text-white">Something went wrong</h1>
      <p className="mt-2 max-w-md text-sm leading-relaxed text-slate-400">
        CYBER MOD hit an unexpected error while rendering this page. Your saved progress and conversations are not affected.
      </p>
      <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
        <Button onClick={reset} variant="primary">
          <RotateCcw className="h-4 w-4" aria-hidden="true" />
          Try again
        </Button>
        <Link href="/dashboard" className={buttonClass('secondary', 'md')}>
          Back to dashboard
        </Link>
      </div>
    </div>
  );
}
