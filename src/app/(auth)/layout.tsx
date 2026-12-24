import type { ReactNode } from 'react';
import { Logo } from '@/components/Logo';

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="relative flex min-h-screen flex-col overflow-hidden">
      <div className="pointer-events-none absolute inset-0 grid-bg opacity-60" aria-hidden="true" />
      <div className="pointer-events-none absolute left-1/2 top-[-14rem] h-[28rem] w-[46rem] max-w-[130vw] -translate-x-1/2 rounded-full bg-emerald-500/[0.13] blur-[100px]" aria-hidden="true" />
      <header className="relative z-10 flex h-16 items-center justify-between px-4 sm:px-8">
        <Logo />
        <a href="/" className="text-xs font-medium text-slate-400 transition hover:text-white">← Back to home</a>
      </header>
      <main className="relative z-10 flex flex-1 items-center justify-center px-4 py-8 sm:px-6">
        {children}
      </main>
      <footer className="relative z-10 px-4 py-5 text-center text-[11px] text-slate-600">
        CYBER MOD · Learn Cybersecurity. Automate Intelligence. Defend the Digital World.
      </footer>
    </div>
  );
}
