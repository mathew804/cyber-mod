import Link from 'next/link';
import { Compass } from 'lucide-react';
import { Logo } from '@/components/Logo';
import { buttonClass } from '@/components/ui';

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center px-5 py-16 text-center">
      <Logo />
      <div className="mt-8 flex h-14 w-14 items-center justify-center rounded-2xl border border-emerald-400/25 bg-emerald-400/[0.08]">
        <Compass className="h-6 w-6 text-emerald-300" aria-hidden="true" />
      </div>
      <p className="mt-5 font-mono text-xs uppercase tracking-[0.25em] text-emerald-300">Error 404</p>
      <h1 className="mt-2 font-display text-2xl font-semibold text-white sm:text-3xl">This page is outside the scope</h1>
      <p className="mt-2 max-w-md text-sm leading-relaxed text-slate-400">
        The page you are looking for does not exist, moved, or is not part of your authorized workspace.
      </p>
      <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
        <Link href="/dashboard" className={buttonClass('primary', 'md')}>
          Open dashboard
        </Link>
        <Link href="/" className={buttonClass('secondary', 'md')}>
          Back to home
        </Link>
      </div>
    </div>
  );
}
