import Link from 'next/link';
import { cn } from '@/lib/utils';

export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 44 44" className={cn('h-9 w-9 shrink-0', className)} aria-hidden="true">
      <defs>
        <linearGradient id="cm-logo-grad" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#34d399" />
          <stop offset="100%" stopColor="#a3e635" />
        </linearGradient>
        <linearGradient id="cm-logo-fill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#10b981" stopOpacity="0.28" />
          <stop offset="100%" stopColor="#a3e635" stopOpacity="0.05" />
        </linearGradient>
      </defs>
      <path d="M22 3.5 38 12v14.2c0 7.2-5.6 11.9-16 14.3-10.4-2.4-16-7.1-16-14.3V12L22 3.5Z" fill="url(#cm-logo-fill)" stroke="url(#cm-logo-grad)" strokeWidth="1.8" />
      <path d="M15.5 16.5 21 21.5l-5.5 5" fill="none" stroke="url(#cm-logo-grad)" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M24 26.5h6.5" fill="none" stroke="#bef264" strokeWidth="2.4" strokeLinecap="round" />
    </svg>
  );
}

export function Logo({
  href = '/',
  compact = false,
  className
}: {
  href?: string;
  compact?: boolean;
  className?: string;
}) {
  const content = (
    <span className={cn('inline-flex items-center gap-2.5', className)}>
      <LogoMark />
      <span className="flex flex-col leading-none">
        <span className="font-display text-[17px] font-bold tracking-[0.12em] text-white">
          CYBER<span className="text-emerald-400">MOD</span>
        </span>
        {!compact ? <span className="mt-1 text-[9px] font-medium uppercase tracking-[0.26em] text-slate-500">Command Center</span> : null}
      </span>
    </span>
  );
  if (!href) return content;
  return (
    <Link href={href} className="inline-flex rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/70" aria-label="CYBER MOD home">
      {content}
    </Link>
  );
}
