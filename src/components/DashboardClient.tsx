'use client';

import { useCallback, useEffect, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  AlertTriangle,
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Bot,
  CalendarCheck,
  CheckCircle2,
  Clock,
  ExternalLink,
  Flame,
  GraduationCap,
  MessageSquareText,
  Newspaper,
  Send,
  Sparkles,
  Star,
  Target,
  TrendingUp,
  Wrench
} from 'lucide-react';
import { AgentIcon } from '@/components/AgentIcon';
import { Badge, Button, Card, EmptyState, ErrorBanner, InfoBanner, ProgressBar, Skeleton, buttonClass } from '@/components/ui';
import { AGENTS, getAgent, isAgentId, type AgentSelection } from '@/lib/agents';
import { ALL_LESSONS, TOTAL_LESSONS, levelProgress } from '@/lib/academy';
import type { PublicAiStatus } from '@/lib/ai/config';
import { LEARNING_RESOURCES } from '@/lib/resources';
import { TOOLS, getTool } from '@/lib/tools';
import { cn, formatMonthYear, formatRelativeTime } from '@/lib/utils';

interface Attempt {
  lessonSlug: string;
  completed: boolean;
  quizScore: number;
  quizTotal: number;
  completedAt: string | null;
  updatedAt: string;
}

interface ProgressData {
  totalLessons: number;
  attempts: Attempt[];
  completedSlugs: string[];
  bookmarkSlugs: string[];
}

interface ConversationSummary {
  id: string;
  agentId: string;
  title: string;
  updatedAt: string;
  preview: string;
  messageCount: number;
}

interface NewsData {
  items: { title: string; source: string; url: string; publishedAt: string | null; summary?: string }[];
  mode: 'live' | 'curated';
  fetchedAt: string;
  note: string;
}

const QUICK_TOOL_SLUGS = ['nmap', 'wireshark', 'burp-suite', 'sqlmap', 'owasp-zap', 'autopsy'];

export function DashboardClient({
  firstName,
  dailyGoal,
  defaultAgent
}: {
  firstName: string;
  dailyGoal: number;
  defaultAgent: AgentSelection;
}) {
  const router = useRouter();
  const [progress, setProgress] = useState<ProgressData | null>(null);
  const [conversations, setConversations] = useState<ConversationSummary[] | null>(null);
  const [status, setStatus] = useState<PublicAiStatus | null>(null);
  const [news, setNews] = useState<NewsData | null>(null);
  const [newsFailed, setNewsFailed] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [prompt, setPrompt] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    setNewsFailed(false);
    try {
      const [progressRes, convRes] = await Promise.all([fetch('/api/progress', { cache: 'no-store' }), fetch('/api/conversations', { cache: 'no-store' })]);
      if (!progressRes.ok || !convRes.ok) throw new Error('Could not load your dashboard data.');
      const progressData = (await progressRes.json()) as ProgressData;
      const convData = (await convRes.json()) as { conversations: ConversationSummary[] };
      setProgress(progressData);
      setConversations(convData.conversations);
    } catch (error) {
      setLoadError(error instanceof Error ? error.message : 'Could not load your dashboard data.');
    } finally {
      setLoading(false);
    }

    fetch('/api/ai/status', { cache: 'no-store' })
      .then(async (response) => (response.ok ? ((await response.json()) as PublicAiStatus) : null))
      .then((data) => setStatus(data))
      .catch(() => setStatus(null));

    fetch('/api/news', { cache: 'no-store' })
      .then(async (response) => {
        if (!response.ok) throw new Error('news failed');
        return (await response.json()) as NewsData;
      })
      .then((data) => setNews(data))
      .catch(() => setNewsFailed(true));
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  if (loading) return <DashboardSkeleton />;
  if (loadError || !progress || !conversations) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16">
        <ErrorBanner message={loadError || 'Could not load your dashboard data.'} onRetry={() => void load()} />
        <div className="mt-4 text-center">
          <Link href="/academy" className={buttonClass('secondary', 'md')}>
            Browse the academy instead
          </Link>
        </div>
      </div>
    );
  }

  const completedSet = new Set(progress.completedSlugs);
  const completedCount = progress.completedSlugs.length;
  const totalLessons = progress.totalLessons || TOTAL_LESSONS;
  const overallPercent = totalLessons > 0 ? Math.round((completedCount / totalLessons) * 100) : 0;
  const completedAttempts = progress.attempts.filter((attempt) => attempt.completed);
  const totalScore = completedAttempts.reduce((sum, attempt) => sum + attempt.quizScore, 0);
  const totalQuestions = completedAttempts.reduce((sum, attempt) => sum + attempt.quizTotal, 0);
  const averageScore = totalQuestions > 0 ? Math.round((totalScore / totalQuestions) * 100) : null;

  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);
  const todayCount = completedAttempts.filter((attempt) => attempt.completedAt && new Date(attempt.completedAt).getTime() >= todayStart.getTime()).length;
  const goalPercent = Math.min(100, Math.round((todayCount / Math.max(1, dailyGoal)) * 100));

  const nextLesson = ALL_LESSONS.find((lesson) => !completedSet.has(lesson.slug)) ?? ALL_LESSONS[0];
  const recentCompleted = [...completedAttempts]
    .filter((attempt) => attempt.completedAt)
    .sort((a, b) => new Date(b.completedAt as string).getTime() - new Date(a.completedAt as string).getTime())
    .slice(0, 4)
    .map((attempt) => ({ attempt, lesson: ALL_LESSONS.find((item) => item.slug === attempt.lessonSlug) }))
    .filter((item): item is { attempt: Attempt; lesson: (typeof ALL_LESSONS)[number] } => Boolean(item.lesson));

  const selectedDefault = isAgentId(defaultAgent) ? getAgent(defaultAgent) : null;

  function handleQuickAsk(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const text = prompt.trim();
    if (!text) return;
    const params = new URLSearchParams();
    params.set('prompt', text.slice(0, 1000));
    if (defaultAgent !== 'auto') params.set('agent', defaultAgent);
    router.push(`/assistant?${params.toString()}`);
  }

  return (
    <div className="mx-auto max-w-[1440px] px-4 py-6 md:px-6 lg:px-8 lg:py-8">
      {/* Welcome */}
      <section className="glass-card relative overflow-hidden p-6 sm:p-8">
        <div className="pointer-events-none absolute inset-0 dot-grid opacity-30" aria-hidden="true" />
        <div className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-emerald-400/[0.13] blur-3xl" aria-hidden="true" />
        <div className="relative flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl">
            <p className="eyebrow">
              <CalendarCheck className="h-3.5 w-3.5" aria-hidden="true" />
              {formatMonthYear(new Date().toISOString())} · Command Center
            </p>
            <h1 className="mt-3 font-display text-3xl font-semibold tracking-tight text-white sm:text-4xl">
              Welcome back, <span className="text-gradient">{firstName}</span>.
            </h1>
            <p className="mt-3 max-w-xl text-sm leading-relaxed text-slate-400 sm:text-[15px]">
              Your lab is ready. Continue your learning path, ask an agent a question, or run a defensive check in the Automation Center.
            </p>
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <Link href={`/academy/${nextLesson.slug}`} className={buttonClass('primary', 'md')}>
                <GraduationCap className="h-4 w-4" aria-hidden="true" />
                {completedCount === 0 ? 'Start first lesson' : 'Continue learning'}
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link href="/assistant" className={buttonClass('secondary', 'md')}>
                <Sparkles className="h-4 w-4 text-emerald-300" aria-hidden="true" />
                Ask CYBER MOD AI
              </Link>
            </div>
          </div>
          <div className="flex shrink-0 flex-col gap-2 rounded-2xl border border-white/[0.07] bg-black/25 p-4 lg:min-w-[240px]">
            <div className="flex items-center justify-between gap-4 text-xs">
              <span className="text-slate-500">Assistant mode</span>
              <Badge tone={status?.mode === 'live' ? 'emerald' : 'amber'}>
                <span className={cn('h-1.5 w-1.5 rounded-full', status?.mode === 'live' ? 'bg-emerald-400' : 'bg-amber-400')} aria-hidden="true" />
                {status ? (status.mode === 'live' ? 'Live AI' : 'Demo mode') : 'Checking…'}
              </Badge>
            </div>
            <div className="flex items-center justify-between gap-4 text-xs">
              <span className="text-slate-500">Next up</span>
              <span className="max-w-[150px] truncate text-right font-medium text-slate-200">{nextLesson.title}</span>
            </div>
            <div className="flex items-center justify-between gap-4 text-xs">
              <span className="text-slate-500">Default agent</span>
              <span className="text-right font-medium text-slate-200">{selectedDefault ? selectedDefault.shortName : 'Auto route'}</span>
            </div>
          </div>
        </div>
      </section>

      {/* Stats */}
      <section className="mt-5 grid grid-cols-2 gap-3.5 xl:grid-cols-4" aria-label="Your security learning stats">
        <StatCard icon={BookOpen} label="Lessons completed" value={`${completedCount}/${totalLessons}`} hint={`${overallPercent}% of the academy`} />
        <StatCard icon={TrendingUp} label="Average quiz score" value={averageScore === null ? '—' : `${averageScore}%`} hint="Best attempt per lesson" />
        <StatCard icon={Target} label="Today's learning goal" value={`${todayCount}/${dailyGoal}`} hint={todayCount >= dailyGoal ? 'Goal reached — strong work' : 'Lessons completed today'} />
        <StatCard icon={MessageSquareText} label="Saved conversations" value={String(conversations.length)} hint={`${progress.bookmarkSlugs.length} bookmarked lesson${progress.bookmarkSlugs.length === 1 ? '' : 's'}`} />
      </section>

      <div className="mt-5 grid gap-5 xl:grid-cols-3">
        {/* Left column */}
        <div className="space-y-5 xl:col-span-2">
          {/* Quick ask */}
          <Card className="relative overflow-hidden border-emerald-400/15 p-5 sm:p-6">
            <div className="pointer-events-none absolute -right-20 -top-20 h-56 w-56 rounded-full bg-emerald-400/10 blur-3xl" aria-hidden="true" />
            <div className="relative flex items-start gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-emerald-400/25 bg-emerald-400/10 text-emerald-300">
                <Sparkles className="h-5 w-5" aria-hidden="true" />
              </span>
              <div>
                <h2 className="font-display text-lg font-semibold text-white">Ask CYBER MOD AI</h2>
                <p className="mt-1 text-[13px] leading-relaxed text-slate-400">
                  {selectedDefault ? `Questions route to ${selectedDefault.name} by default.` : 'Auto route picks the best specialist for your question.'} You can change the agent in the assistant.
                </p>
              </div>
            </div>
            <form onSubmit={handleQuickAsk} className="relative mt-4">
              <label htmlFor="quick-ask" className="sr-only">Ask CYBER MOD AI</label>
              <textarea
                id="quick-ask"
                value={prompt}
                onChange={(event) => setPrompt(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter' && !event.shiftKey) {
                    event.preventDefault();
                    event.currentTarget.form?.requestSubmit();
                  }
                }}
                rows={2}
                maxLength={1000}
                placeholder="Ask a cybersecurity question, paste an error, or request a lab plan…"
                className="field min-h-[76px] resize-none pr-14"
              />
              <button
                type="submit"
                disabled={!prompt.trim()}
                className="absolute bottom-3 right-3 flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-r from-emerald-400 to-lime-300 text-emerald-950 transition hover:from-emerald-300 hover:to-lime-200 disabled:cursor-not-allowed disabled:opacity-40"
                aria-label="Send question to the AI assistant"
              >
                <Send className="h-4 w-4" aria-hidden="true" />
              </button>
            </form>
            <div className="relative mt-3 flex flex-wrap gap-2">
              {(selectedDefault ? selectedDefault.quickPrompts : ['Teach me Linux basics with a safe lab exercise', 'Explain SQL injection and how to fix it', 'What indicators should I check in a phishing email?']).map((suggestion) => (
                <button
                  key={suggestion}
                  type="button"
                  onClick={() => setPrompt(suggestion)}
                  className="rounded-full border border-white/[0.08] bg-white/[0.025] px-3 py-1.5 text-left text-[11.5px] text-slate-300 transition hover:border-emerald-400/30 hover:bg-emerald-400/[0.07] hover:text-emerald-100"
                >
                  {suggestion}
                </button>
              ))}
            </div>
          </Card>

          <div className="grid gap-5 lg:grid-cols-2">
            {/* Learning progress */}
            <Card className="flex flex-col p-5 sm:p-6">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="font-display text-lg font-semibold text-white">Learning progress</h2>
                  <p className="mt-1 text-[13px] text-slate-400">Your journey through the academy.</p>
                </div>
                <span className="flex h-9 w-9 items-center justify-center rounded-xl border border-emerald-400/20 bg-emerald-400/[0.07] text-emerald-300">
                  <GraduationCap className="h-4 w-4" aria-hidden="true" />
                </span>
              </div>
              <div className="mt-5 flex items-end justify-between">
                <p className="font-display text-4xl font-semibold text-white">{overallPercent}%</p>
                <p className="pb-1 text-xs text-slate-500">{completedCount} of {totalLessons} lessons</p>
              </div>
              <ProgressBar value={overallPercent} className="mt-3 h-2" />
              <div className="mt-5 space-y-3">
                {progress.attempts.filter((a) => a.completed).length === 0 ? (
                  <p className="text-[13px] leading-relaxed text-slate-400">
                    You have not completed a lesson yet. Each quiz needs 2 of 3 correct answers. Start with <span className="text-slate-200">{nextLesson.title}</span>.
                  </p>
                ) : (
                  <div className="flex items-center gap-3 rounded-xl border border-white/[0.06] bg-white/[0.025] px-3.5 py-3">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-emerald-400/10 text-emerald-300">
                      <Flame className="h-4 w-4" aria-hidden="true" />
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-[13px] font-medium text-slate-100">Keep the momentum going</p>
                      <p className="truncate text-[11.5px] text-slate-500">Next: {nextLesson.title} · {nextLesson.minutes} min</p>
                    </div>
                  </div>
                )}
              </div>
              <div className="mt-auto pt-5">
                <Link href={`/academy/${nextLesson.slug}`} className={buttonClass('outline', 'md', 'w-full')}>
                  {completedCount === 0 ? 'Start learning path' : 'Continue next lesson'}
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>
            </Card>

            {/* Recently completed */}
            <Card className="flex flex-col p-5 sm:p-6">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="font-display text-lg font-semibold text-white">Recently completed</h2>
                  <p className="mt-1 text-[13px] text-slate-400">Lessons you passed most recently.</p>
                </div>
                <span className="flex h-9 w-9 items-center justify-center rounded-xl border border-emerald-400/20 bg-emerald-400/[0.07] text-emerald-300">
                  <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                </span>
              </div>
              <div className="mt-4 flex-1">
                {recentCompleted.length === 0 ? (
                  <EmptyState title="No completed lessons yet" description="Pass a lesson quiz to see it here." />
                ) : (
                  <ul className="space-y-2.5">
                    {recentCompleted.map(({ attempt, lesson }) => (
                      <li key={lesson.slug}>
                        <Link
                          href={`/academy/${lesson.slug}`}
                          className="flex items-center gap-3 rounded-xl border border-white/[0.05] bg-white/[0.02] px-3 py-2.5 transition hover:border-emerald-400/25 hover:bg-emerald-400/[0.04]"
                        >
                          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-emerald-400/10 text-emerald-300">
                            <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-[13px] font-medium text-slate-100">{lesson.title}</span>
                            <span className="mt-0.5 block text-[11px] text-slate-500">
                              {attempt.quizScore}/{attempt.quizTotal} correct · {formatRelativeTime(attempt.completedAt)}
                            </span>
                          </span>
                          <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-slate-600" aria-hidden="true" />
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
              <div className="pt-4">
                <Link href="/academy" className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-300 transition hover:text-emerald-200">
                  View all lessons <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </div>
            </Card>
          </div>

          {/* Agents */}
          <Card className="p-5 sm:p-6">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="font-display text-lg font-semibold text-white">Your AI agents</h2>
                <p className="mt-1 text-[13px] text-slate-400">Seven specialists. Open one directly or let Auto route decide.</p>
              </div>
              <Link href="/agents" className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-300 transition hover:text-emerald-200">
                Agent details <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>
            <div className="mt-4 grid gap-3 sm:grid-cols-2 2xl:grid-cols-3">
              {AGENTS.map((agent) => (
                <Link
                  key={agent.id}
                  href={`/assistant?agent=${agent.id}`}
                  className="group flex items-start gap-3 rounded-xl border border-white/[0.06] bg-white/[0.02] p-3.5 transition hover:-translate-y-0.5 hover:border-white/[0.14] hover:bg-white/[0.04]"
                >
                  <span
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border"
                    style={{ borderColor: `${agent.color}33`, backgroundColor: `${agent.color}14`, color: agent.color }}
                  >
                    <AgentIcon agentId={agent.id} className="h-4 w-4" />
                  </span>
                  <span className="min-w-0">
                    <span className="block truncate text-[12.5px] font-semibold tracking-tight text-slate-100">{agent.name}</span>
                    <span className="mt-0.5 line-clamp-2 block text-[11.5px] leading-relaxed text-slate-500">{agent.tagline}</span>
                  </span>
                  <ArrowUpRight className="ml-auto h-3.5 w-3.5 shrink-0 text-slate-600 transition group-hover:text-emerald-300" aria-hidden="true" />
                </Link>
              ))}
            </div>
          </Card>
        </div>

        {/* Right column */}
        <div className="space-y-5">
          {/* Daily goal */}
          <Card className="p-5 sm:p-6">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="font-display text-lg font-semibold text-white">Daily learning goal</h2>
                <p className="mt-1 text-[13px] text-slate-400">Small steps, every day.</p>
              </div>
              <span className="flex h-9 w-9 items-center justify-center rounded-xl border border-lime-400/20 bg-lime-400/[0.07] text-lime-300">
                <Target className="h-4 w-4" aria-hidden="true" />
              </span>
            </div>
            <div className="mt-5 flex items-center gap-5">
              <div className="relative h-28 w-28 shrink-0">
                <svg viewBox="0 0 100 100" className="h-full w-full -rotate-90" role="img" aria-label={`Daily goal ${goalPercent}% complete`}>
                  <defs>
                    <linearGradient id="goal-ring-gradient" x1="0" y1="0" x2="1" y2="1">
                      <stop offset="0%" stopColor="#34d399" />
                      <stop offset="100%" stopColor="#a3e635" />
                    </linearGradient>
                  </defs>
                  <circle cx="50" cy="50" r="40" fill="none" stroke="rgba(255,255,255,0.07)" strokeWidth="8" />
                  <circle
                    cx="50"
                    cy="50"
                    r="40"
                    fill="none"
                    stroke="url(#goal-ring-gradient)"
                    strokeWidth="8"
                    strokeLinecap="round"
                    strokeDasharray={2 * Math.PI * 40}
                    strokeDashoffset={2 * Math.PI * 40 * (1 - goalPercent / 100)}
                    className="transition-[stroke-dashoffset] duration-700"
                  />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <span className="font-display text-xl font-semibold text-white">{goalPercent}%</span>
                  <span className="text-[10px] uppercase tracking-wider text-slate-500">of goal</span>
                </div>
              </div>
              <div className="min-w-0">
                <p className="font-display text-2xl font-semibold text-white">
                  {todayCount}<span className="text-slate-500"> / {dailyGoal}</span>
                </p>
                <p className="mt-1 text-[13px] text-slate-400">lesson{dailyGoal === 1 ? '' : 's'} completed today</p>
                <p className="mt-2 text-[11.5px] leading-relaxed text-slate-500">
                  {todayCount >= dailyGoal ? 'Daily goal complete. Extra practice is a bonus.' : `Complete ${dailyGoal - todayCount} more lesson${dailyGoal - todayCount === 1 ? '' : 's'} to reach today's goal.`}
                </p>
              </div>
            </div>
            <Link href="/settings" className="mt-5 inline-flex items-center gap-1.5 text-xs font-medium text-slate-400 transition hover:text-emerald-200">
              <Target className="h-3.5 w-3.5" aria-hidden="true" />
              Adjust daily goal in Settings
            </Link>
          </Card>

          {/* Quick access tools */}
          <Card className="p-5 sm:p-6">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="font-display text-lg font-semibold text-white">Quick-access tools</h2>
                <p className="mt-1 text-[13px] text-slate-400">Jump straight into a guided tool reference.</p>
              </div>
              <span className="flex h-9 w-9 items-center justify-center rounded-xl border border-emerald-400/20 bg-emerald-400/[0.07] text-emerald-300">
                <Wrench className="h-4 w-4" aria-hidden="true" />
              </span>
            </div>
            <div className="mt-4 grid gap-2">
              {QUICK_TOOL_SLUGS.map((slug) => {
                const tool = getTool(slug);
                if (!tool) return null;
                return (
                  <Link
                    key={slug}
                    href={`/tools?tool=${slug}`}
                    className="group flex items-center gap-3 rounded-xl border border-white/[0.05] bg-white/[0.02] px-3 py-2.5 transition hover:border-emerald-400/20 hover:bg-emerald-400/[0.04]"
                  >
                    <span className="h-2 w-2 rounded-full" style={{ backgroundColor: tool.color }} aria-hidden="true" />
                    <span className="min-w-0 flex-1">
                      <span className="block text-[13px] font-medium text-slate-100">{tool.name}</span>
                      <span className="block truncate text-[11px] text-slate-500">{tool.category}</span>
                    </span>
                    <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-slate-600 transition group-hover:text-emerald-300" aria-hidden="true" />
                  </Link>
                );
              })}
            </div>
            <div className="mt-4 grid grid-cols-2 gap-2">
              <Link href="/terminal" className={buttonClass('subtle', 'sm', 'w-full')}>Terminal Lab</Link>
              <Link href="/automation" className={buttonClass('subtle', 'sm', 'w-full')}>Automation</Link>
            </div>
            <p className="mt-3 text-[11px] text-slate-500">{TOOLS.length} tools documented in the Tool Explorer.</p>
          </Card>

          {/* Recent conversations */}
          <Card className="p-5 sm:p-6">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="font-display text-lg font-semibold text-white">Recent AI conversations</h2>
                <p className="mt-1 text-[13px] text-slate-400">Pick up where you left off.</p>
              </div>
              <span className="flex h-9 w-9 items-center justify-center rounded-xl border border-emerald-400/20 bg-emerald-400/[0.07] text-emerald-300">
                <Bot className="h-4 w-4" aria-hidden="true" />
              </span>
            </div>
            <div className="mt-4">
              {conversations.length === 0 ? (
                <EmptyState
                  title="No conversations yet"
                  description="Ask a question and your chat history will appear here."
                  action={<Link href="/assistant" className={buttonClass('outline', 'sm')}>Start a chat</Link>}
                />
              ) : (
                <ul className="space-y-2">
                  {conversations.slice(0, 4).map((conversation) => {
                    const agent = isAgentId(conversation.agentId) ? getAgent(conversation.agentId) : null;
                    return (
                      <li key={conversation.id}>
                        <Link
                          href={`/assistant?c=${conversation.id}`}
                          className="group flex items-start gap-3 rounded-xl border border-white/[0.05] bg-white/[0.02] px-3 py-2.5 transition hover:border-emerald-400/20 hover:bg-emerald-400/[0.04]"
                        >
                          <span
                            className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border"
                            style={agent ? { borderColor: `${agent.color}33`, backgroundColor: `${agent.color}14`, color: agent.color } : undefined}
                          >
                            {agent ? <AgentIcon agentId={agent.id} className="h-3.5 w-3.5" /> : <Bot className="h-3.5 w-3.5" aria-hidden="true" />}
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-[13px] font-medium text-slate-100">{conversation.title}</span>
                            <span className="mt-0.5 block truncate text-[11px] text-slate-500">
                              {agent?.shortName ?? 'Assistant'} · {formatRelativeTime(conversation.updatedAt)}
                            </span>
                          </span>
                          <ArrowRight className="mt-1 h-3.5 w-3.5 shrink-0 text-slate-600 transition group-hover:translate-x-0.5 group-hover:text-emerald-300" aria-hidden="true" />
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
            {conversations.length > 0 ? (
              <div className="mt-4">
                <Link href="/assistant" className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-300 transition hover:text-emerald-200">
                  Open the assistant <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </div>
            ) : null}
          </Card>
        </div>
      </div>

      {/* Learning paths */}
      <section className="mt-8">
        <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="font-display text-xl font-semibold text-white">Cybersecurity learning paths</h2>
            <p className="mt-1 text-[13px] text-slate-400">Four levels, from foundations to AI-assisted defence.</p>
          </div>
          <Link href="/academy" className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-300 transition hover:text-emerald-200">
            Open the academy <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 2xl:grid-cols-4">
          {levelProgress(progress.completedSlugs).map((level) => (
            <Card key={level.id} className="flex flex-col p-5">
              <div className="flex items-center justify-between gap-3">
                <Badge tone={level.id === 4 ? 'lime' : 'emerald'}>{level.label}</Badge>
                <span className="text-[11px] font-medium text-slate-500">{level.completed}/{level.total} done</span>
              </div>
              <h3 className="mt-3 font-display text-lg font-semibold text-white">{level.name}</h3>
              <p className="mt-1.5 line-clamp-2 text-[12.5px] leading-relaxed text-slate-400">{level.description}</p>
              <ProgressBar value={level.percent} className="mt-4" />
              <div className="mt-4 flex items-center justify-between gap-3">
                <span className="text-[11.5px] text-slate-500">{level.percent}% complete</span>
                {level.nextLesson ? (
                  <Link
                    href={`/academy/${level.nextLesson.slug}`}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-300 transition hover:text-emerald-200"
                  >
                    {level.completed === 0 ? 'Start' : 'Continue'} <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                ) : (
                  <span className="inline-flex items-center gap-1 text-xs font-medium text-lime-300">
                    <Star className="h-3.5 w-3.5" aria-hidden="true" /> Level complete
                  </span>
                )}
              </div>
            </Card>
          ))}
        </div>
      </section>

      {/* News & resources */}
      <section className="mt-8 grid gap-5 lg:grid-cols-[1.35fr_1fr]">
        <Card className="p-5 sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="flex items-center gap-2 font-display text-lg font-semibold text-white">
                <Newspaper className="h-4 w-4 text-emerald-300" aria-hidden="true" />
                Security news &amp; advisories
              </h2>
              <p className="mt-1 text-[13px] text-slate-400">Headlines and advisories to keep your knowledge current.</p>
            </div>
            {news ? (
              <Badge tone={news.mode === 'live' ? 'emerald' : 'amber'}>{news.mode === 'live' ? 'Live RSS' : 'Curated links'}</Badge>
            ) : null}
          </div>
          <div className="mt-4">
            {news ? (
              <>
                <ul className="divide-y divide-white/[0.05]">
                  {news.items.map((item) => (
                    <li key={item.url} className="py-3 first:pt-0 last:pb-0">
                      <a href={item.url} target="_blank" rel="noopener noreferrer" className="group block">
                        <div className="flex items-start gap-3">
                          <div className="min-w-0 flex-1">
                            <p className="text-[13.5px] font-medium leading-snug text-slate-100 transition group-hover:text-emerald-200">{item.title}</p>
                            {item.summary ? <p className="mt-1 line-clamp-2 text-[12px] leading-relaxed text-slate-500">{item.summary}</p> : null}
                            <p className="mt-1.5 text-[11px] text-slate-500">
                              {item.source}
                              {item.publishedAt ? ` · ${formatRelativeTime(item.publishedAt)}` : ''}
                            </p>
                          </div>
                          <ExternalLink className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-600 transition group-hover:text-emerald-300" aria-hidden="true" />
                        </div>
                      </a>
                    </li>
                  ))}
                </ul>
                <p className="mt-3 text-[11px] leading-relaxed text-slate-600">{news.note}</p>
              </>
            ) : newsFailed ? (
              <InfoBanner tone="amber">Live news could not be loaded. Use the curated learning resources beside this card.</InfoBanner>
            ) : (
              <div className="space-y-3" aria-label="Loading security news">
                <Skeleton className="h-12 w-full" />
                <Skeleton className="h-12 w-full" />
                <Skeleton className="h-12 w-full" />
              </div>
            )}
          </div>
        </Card>

        <Card className="p-5 sm:p-6">
          <h2 className="flex items-center gap-2 font-display text-lg font-semibold text-white">
            <BookOpen className="h-4 w-4 text-emerald-300" aria-hidden="true" />
            Learning resources
          </h2>
          <p className="mt-1 text-[13px] text-slate-400">Trusted places to go deeper after a lesson.</p>
          <ul className="mt-4 space-y-2.5">
            {LEARNING_RESOURCES.slice(0, 4).map((resource) => (
              <li key={resource.url}>
                <a
                  href={resource.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group flex items-start gap-3 rounded-xl border border-white/[0.05] bg-white/[0.02] px-3.5 py-3 transition hover:border-emerald-400/20 hover:bg-emerald-400/[0.04]"
                >
                  <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-emerald-400/10 text-emerald-300">
                    <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-[13px] font-medium text-slate-100 group-hover:text-emerald-100">{resource.title}</span>
                    <span className="mt-0.5 block text-[11.5px] leading-relaxed text-slate-500">{resource.provider} · {resource.tag}</span>
                  </span>
                  <ExternalLink className="mt-1 h-3.5 w-3.5 shrink-0 text-slate-600 group-hover:text-emerald-300" aria-hidden="true" />
                </a>
              </li>
            ))}
          </ul>
          <p className="mt-3 text-[11px] leading-relaxed text-slate-600">External resources open in a new tab. Always follow their terms and your local law.</p>
        </Card>
      </section>

      <div className="mt-6 flex items-start gap-2.5 rounded-xl border border-white/[0.05] bg-white/[0.02] px-4 py-3 text-[11.5px] leading-relaxed text-slate-500">
        <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-300/80" aria-hidden="true" />
        CYBER MOD supports authorized security learning only. Practice in your own lab, a CTF, or systems you have written permission to test.
      </div>
    </div>
  );
}

function StatCard({
  icon: Icon,
  label,
  value,
  hint
}: {
  icon: typeof BookOpen;
  label: string;
  value: string;
  hint: string;
}) {
  return (
    <div className="glass-card glass-card-hover p-4 sm:p-5">
      <div className="flex items-start justify-between gap-2">
        <p className="text-[11px] font-medium uppercase tracking-[0.12em] text-slate-500">{label}</p>
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-emerald-400/15 bg-emerald-400/[0.06] text-emerald-300">
          <Icon className="h-4 w-4" aria-hidden="true" />
        </span>
      </div>
      <p className="mt-2 font-display text-2xl font-semibold tracking-tight text-white sm:text-[28px]">{value}</p>
      <p className="mt-1 text-[11.5px] text-slate-500">{hint}</p>
    </div>
  );
}

function DashboardSkeleton() {
  return (
    <div className="mx-auto max-w-[1440px] space-y-5 px-4 py-6 md:px-6 lg:px-8 lg:py-8" aria-label="Loading dashboard">
      <Skeleton className="h-48 w-full rounded-2xl" />
      <div className="grid grid-cols-2 gap-3.5 xl:grid-cols-4">
        <Skeleton className="h-28 rounded-2xl" />
        <Skeleton className="h-28 rounded-2xl" />
        <Skeleton className="h-28 rounded-2xl" />
        <Skeleton className="h-28 rounded-2xl" />
      </div>
      <div className="grid gap-5 xl:grid-cols-3">
        <div className="space-y-5 xl:col-span-2">
          <Skeleton className="h-56 rounded-2xl" />
          <div className="grid gap-5 lg:grid-cols-2">
            <Skeleton className="h-72 rounded-2xl" />
            <Skeleton className="h-72 rounded-2xl" />
          </div>
          <Skeleton className="h-64 rounded-2xl" />
        </div>
        <div className="space-y-5">
          <Skeleton className="h-64 rounded-2xl" />
          <Skeleton className="h-80 rounded-2xl" />
          <Skeleton className="h-64 rounded-2xl" />
        </div>
      </div>
    </div>
  );
}
