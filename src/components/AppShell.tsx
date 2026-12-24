'use client';

import { useEffect, useState, type ReactNode } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  Bot,
  FlaskConical,
  GraduationCap,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquareText,
  Settings,
  Sparkles,
  SquareTerminal,
  UserRound,
  Workflow,
  Wrench,
  X,
  type LucideIcon
} from 'lucide-react';
import type { PublicAiStatus } from '@/lib/ai/config';
import { cn, initials } from '@/lib/utils';
import { Logo } from './Logo';

interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
}

const NAV_GROUPS: { label: string; items: NavItem[] }[] = [
  {
    label: 'Workspace',
    items: [
      { href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
      { href: '/assistant', label: 'AI Assistant', icon: MessageSquareText },
      { href: '/agents', label: 'AI Agents', icon: Bot },
      { href: '/automation', label: 'Automation Center', icon: Workflow },
      { href: '/terminal', label: 'Terminal Lab', icon: SquareTerminal },
      { href: '/labs', label: 'Labs & Projects', icon: FlaskConical }
    ]
  },
  {
    label: 'Learn',
    items: [
      { href: '/academy', label: 'Academy', icon: GraduationCap },
      { href: '/tools', label: 'Tool Explorer', icon: Wrench }
    ]
  },
  {
    label: 'Account',
    items: [
      { href: '/profile', label: 'Profile', icon: UserRound },
      { href: '/settings', label: 'Settings', icon: Settings }
    ]
  }
];

const ALL_ITEMS = NAV_GROUPS.flatMap((group) => group.items);

function pageTitle(pathname: string): string {
  const sorted = [...ALL_ITEMS].sort((a, b) => b.href.length - a.href.length);
  return sorted.find((item) => pathname === item.href || pathname.startsWith(`${item.href}/`))?.label ?? 'CYBER MOD';
}

export function AppShell({ user, children }: { user: { id: string; name: string; email: string }; children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [status, setStatus] = useState<PublicAiStatus | null>(null);
  const [statusFailed, setStatusFailed] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const title = pageTitle(pathname);
  const onAssistant = pathname.startsWith('/assistant');

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  useEffect(() => {
    let cancelled = false;
    fetch('/api/ai/status', { cache: 'no-store' })
      .then(async (response) => {
        if (!response.ok) throw new Error('status failed');
        return (await response.json()) as PublicAiStatus;
      })
      .then((data) => {
        if (!cancelled) setStatus(data);
      })
      .catch(() => {
        if (!cancelled) setStatusFailed(true);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!mobileOpen) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previous;
    };
  }, [mobileOpen]);

  async function handleLogout() {
    if (loggingOut) return;
    setLoggingOut(true);
    try {
      await fetch('/api/auth/logout', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' });
    } catch {
      // The client cookie is cleared by the server response. If the request failed, still send the user to login.
    }
    router.push('/');
    router.refresh();
  }

  const modeLabel = status ? (status.mode === 'live' ? 'AI live' : 'Demo mode') : statusFailed ? 'AI status' : 'Checking AI…';
  const modeDetail = status?.detail ?? (statusFailed ? 'AI status could not be loaded.' : 'Checking whether a live provider is connected.');
  const modeTone = status?.mode === 'live'
    ? 'border-emerald-400/25 bg-emerald-400/[0.08] text-emerald-200'
    : 'border-amber-400/25 bg-amber-400/[0.08] text-amber-200';
  const modeDot = status?.mode === 'live' ? 'bg-emerald-400' : 'bg-amber-400';

  function renderSidebar(content: ReactNode) {
    return (
      <div className="flex h-full min-h-0 flex-col">
        <div className="flex h-16 shrink-0 items-center justify-between border-b border-white/[0.06] px-5">
          <Logo href="/dashboard" />
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-white/[0.06] hover:text-white lg:hidden"
            aria-label="Close navigation menu"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <nav className="min-h-0 flex-1 space-y-5 overflow-y-auto px-3 py-4" aria-label="Main navigation">
          {NAV_GROUPS.map((group) => (
            <div key={group.label}>
              <p className="px-3 pb-1.5 text-[10px] font-semibold uppercase tracking-[0.2em] text-slate-500">{group.label}</p>
              <div className="space-y-0.5">
                {group.items.map((item) => {
                  const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
                  const Icon = item.icon;
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      aria-current={active ? 'page' : undefined}
                      className={cn(
                        'group flex items-center gap-3 rounded-xl border px-3 py-2.5 text-[13.5px] font-medium transition',
                        active
                          ? 'border-emerald-400/20 bg-emerald-400/[0.09] text-emerald-100 shadow-[inset_0_0_24px_-14px_rgba(52,211,153,0.9)]'
                          : 'border-transparent text-slate-400 hover:bg-white/[0.04] hover:text-slate-100'
                      )}
                    >
                      <Icon className={cn('h-[18px] w-[18px] shrink-0', active ? 'text-emerald-300' : 'text-slate-500 group-hover:text-slate-300')} strokeWidth={1.8} aria-hidden="true" />
                      <span className="truncate">{item.label}</span>
                      {active ? <span className="ml-auto h-1.5 w-1.5 rounded-full bg-lime-300 shadow-[0_0_8px_rgba(163,230,53,0.9)]" aria-hidden="true" /> : null}
                    </Link>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        <div className="shrink-0 space-y-3 border-t border-white/[0.06] p-3">
          <Link
            href="/settings"
            className={cn('flex items-start gap-2.5 rounded-xl border px-3 py-2.5 transition hover:bg-white/[0.05]', modeTone)}
            title={modeDetail}
          >
            <span className="relative mt-1.5 flex h-2 w-2 shrink-0">
              <span className={cn('absolute inline-flex h-full w-full rounded-full opacity-60', status?.mode === 'live' ? 'animate-ping bg-emerald-400' : 'bg-amber-400')} />
              <span className={cn('relative inline-flex h-2 w-2 rounded-full', modeDot)} />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-xs font-semibold">{modeLabel}</span>
              <span className="mt-0.5 block truncate text-[11px] font-normal opacity-75">
                {status?.mode === 'live' ? `${status.provider} · ${status.model}` : status?.mode === 'demo' ? 'Built-in study notes · no live LLM' : statusFailed ? 'Status unavailable' : 'Checking provider…'}
              </span>
            </span>
          </Link>

          <div className="flex items-center gap-3 rounded-xl border border-white/[0.06] bg-white/[0.025] px-3 py-2.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-emerald-400/30 to-lime-300/20 font-display text-xs font-bold text-emerald-100 ring-1 ring-emerald-400/25">
              {initials(user.name)}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-[13px] font-semibold text-slate-100">{user.name}</p>
              <p className="truncate text-[11px] text-slate-500">{user.email}</p>
            </div>
            <button
              type="button"
              onClick={handleLogout}
              disabled={loggingOut}
              className="rounded-lg p-2 text-slate-500 transition hover:bg-rose-500/10 hover:text-rose-300 disabled:opacity-50"
              aria-label="Sign out"
              title="Sign out"
            >
              <LogOut className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen">
      <a
        href="#main"
        className="sr-only z-[70] rounded-lg bg-emerald-400 px-4 py-2 text-sm font-semibold text-emerald-950 focus:not-sr-only focus:fixed focus:left-4 focus:top-4"
      >
        Skip to main content
      </a>

      <aside className="fixed inset-y-0 left-0 z-40 hidden w-[260px] border-r border-white/[0.06] bg-ink-900/80 backdrop-blur-xl lg:block">
        {renderSidebar(null)}
      </aside>

      {mobileOpen ? (
        <div className="fixed inset-0 z-[60] lg:hidden" role="dialog" aria-modal="true" aria-label="Navigation menu">
          <button type="button" className="absolute inset-0 h-full w-full cursor-default bg-black/70 backdrop-blur-sm" onClick={() => setMobileOpen(false)} aria-label="Close navigation menu" />
          <aside className="absolute inset-y-0 left-0 w-[280px] max-w-[85vw] border-r border-white/[0.08] bg-ink-900 shadow-2xl">{renderSidebar(null)}</aside>
        </div>
      ) : null}

      <div className="lg:pl-[260px]">
        <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-white/[0.06] bg-ink-950/80 px-4 backdrop-blur-xl md:px-6 lg:px-8">
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            className="rounded-lg p-2 text-slate-300 transition hover:bg-white/[0.06] hover:text-white lg:hidden"
            aria-label="Open navigation menu"
            aria-expanded={mobileOpen}
          >
            <Menu className="h-5 w-5" aria-hidden="true" />
          </button>
          <div className="lg:hidden">
            <Logo href="/dashboard" compact />
          </div>
          <h1 className="hidden min-w-0 truncate font-display text-[15px] font-semibold tracking-tight text-slate-100 lg:block">{title}</h1>

          <div className="ml-auto flex items-center gap-2 sm:gap-3">
            <Link
              href="/settings"
              title={modeDetail}
              className={cn('inline-flex items-center gap-2 rounded-full border px-2.5 py-1 text-[11px] font-semibold sm:px-3', modeTone)}
            >
              <span className={cn('h-1.5 w-1.5 rounded-full', modeDot, status?.mode === 'live' ? 'animate-pulse-dot' : '')} aria-hidden="true" />
              <span>{modeLabel}</span>
            </Link>
            {!onAssistant ? (
              <Link
                href="/assistant"
                className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-gradient-to-r from-emerald-400 to-lime-300 px-3 text-xs font-semibold text-emerald-950 shadow-[0_0_24px_-10px_rgba(163,230,53,0.7)] transition hover:from-emerald-300 hover:to-lime-200"
              >
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                <span className="hidden sm:inline">Ask AI</span>
              </Link>
            ) : null}
          </div>
        </header>

        <main id="main" className="min-h-[calc(100vh-4rem)]">
          {children}
        </main>
      </div>
    </div>
  );
}
