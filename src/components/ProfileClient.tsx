'use client';

import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowRight,
  Bookmark,
  CalendarDays,
  CheckCircle2,
  Clock3,
  GraduationCap,
  Layers,
  MessageSquareText,
  Pencil,
  UserRound
} from 'lucide-react';
import { Badge, Button, Card, ErrorBanner, PageHeader, ProgressBar, Skeleton } from '@/components/ui';
import { ALL_LESSONS, TOTAL_LESSONS, getLesson, levelProgress } from '@/lib/academy';
import { formatDate, formatMonthYear, initials } from '@/lib/utils';

interface ProfileUser {
  id: string;
  name: string;
  email: string;
  role: string;
  createdAt: string;
}

interface Attempt {
  lessonSlug: string;
  completed: boolean;
  quizScore: number;
  quizTotal: number;
  completedAt: string | null;
  updatedAt: string | null;
}

interface ProgressResponse {
  totalLessons: number;
  attempts: Attempt[];
  completedSlugs: string[];
  bookmarkSlugs: string[];
}

interface ConversationsResponse {
  conversations: Array<{
    id: string;
    agentId: string;
    title: string;
    createdAt: string;
    updatedAt: string;
    preview: string;
    messageCount: number;
  }>;
}

async function readError(response: Response, fallback: string): Promise<string> {
  try {
    const data = (await response.json()) as { error?: string };
    if (typeof data.error === 'string' && data.error.trim()) return data.error;
  } catch {
    // ignore
  }
  return fallback;
}

export function ProfileClient({ user }: { user: ProfileUser }) {
  const router = useRouter();
  const [progress, setProgress] = useState<ProgressResponse | null>(null);
  const [conversations, setConversations] = useState<ConversationsResponse['conversations']>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [name, setName] = useState(user.name);
  const [savingName, setSavingName] = useState(false);
  const [nameError, setNameError] = useState<string | null>(null);
  const [nameNotice, setNameNotice] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const [progressResponse, conversationsResponse] = await Promise.all([
        fetch('/api/progress', { cache: 'no-store' }),
        fetch('/api/conversations', { cache: 'no-store' })
      ]);
      if (!progressResponse.ok) throw new Error(await readError(progressResponse, 'Could not load your learning progress.'));
      if (!conversationsResponse.ok) throw new Error(await readError(conversationsResponse, 'Could not load your conversations.'));
      const progressData = (await progressResponse.json()) as ProgressResponse;
      const conversationData = (await conversationsResponse.json()) as ConversationsResponse;
      setProgress(progressData);
      setConversations(conversationData.conversations ?? []);
    } catch (error) {
      setLoadError(error instanceof Error ? error.message : 'Could not load your profile data.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const completedCount = progress?.completedSlugs.length ?? 0;
  const totalLessons = progress?.totalLessons ?? TOTAL_LESSONS;
  const attempts = progress?.attempts ?? [];

  const averageScore = useMemo(() => {
    const scored = attempts.filter((attempt) => attempt.quizTotal > 0);
    if (scored.length === 0) return null;
    const sum = scored.reduce((total, attempt) => total + (attempt.quizScore / attempt.quizTotal) * 100, 0);
    return Math.round(sum / scored.length);
  }, [attempts]);

  const levels = useMemo(() => levelProgress(progress?.completedSlugs ?? []), [progress?.completedSlugs]);

  const recentCompleted = useMemo(
    () =>
      attempts
        .filter((attempt) => attempt.completed)
        .slice()
        .sort((a, b) => new Date(b.completedAt ?? b.updatedAt ?? 0).getTime() - new Date(a.completedAt ?? a.updatedAt ?? 0).getTime())
        .slice(0, 6),
    [attempts]
  );

  const bookmarkedLessons = useMemo(
    () =>
      (progress?.bookmarkSlugs ?? [])
        .map((slug) => getLesson(slug))
        .filter((lesson): lesson is NonNullable<ReturnType<typeof getLesson>> => Boolean(lesson)),
    [progress?.bookmarkSlugs]
  );

  async function handleNameSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (savingName) return;
    const trimmed = name.trim();
    setNameError(null);
    setNameNotice(null);
    if (trimmed.length < 2) {
      setNameError('Name must be at least 2 characters.');
      return;
    }
    if (trimmed.length > 60) {
      setNameError('Name must be 60 characters or fewer.');
      return;
    }
    if (trimmed === user.name) {
      setNameNotice('That is already your display name.');
      return;
    }
    setSavingName(true);
    try {
      const response = await fetch('/api/account', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: trimmed })
      });
      if (!response.ok) throw new Error(await readError(response, 'Could not update your name.'));
      const data = (await response.json()) as { user?: { name?: string } };
      const nextName = data.user?.name ?? trimmed;
      setName(nextName);
      setNameNotice('Display name updated.');
      router.refresh();
    } catch (error) {
      setNameError(error instanceof Error ? error.message : 'Could not update your name.');
    } finally {
      setSavingName(false);
    }
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 md:px-6 lg:px-8 lg:py-8">
      <PageHeader
        eyebrow="Your Profile"
        title="Your learning identity."
        description="See your progress across the Academy, your quiz record, and the lessons you bookmarked. You can change your display name here."
      />

      <div className="grid gap-5 lg:grid-cols-[310px_minmax(0,1fr)]">
        {/* Identity */}
        <div className="space-y-5">
          <Card className="p-5 sm:p-6">
            <div className="flex items-center gap-4">
              <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-400/35 to-lime-300/20 font-display text-xl font-bold text-emerald-50 ring-1 ring-emerald-400/30">
                {initials(name || user.name)}
              </div>
              <div className="min-w-0">
                <h2 className="truncate font-display text-xl font-semibold tracking-tight text-white">{name || user.name}</h2>
                <p className="mt-0.5 break-all text-[12.5px] text-slate-400">{user.email}</p>
                <div className="mt-2 flex flex-wrap items-center gap-1.5">
                  <Badge tone="emerald"><UserRound className="h-3 w-3" aria-hidden="true" /> {user.role ? user.role.charAt(0).toUpperCase() + user.role.slice(1) : 'Learner'}</Badge>
                </div>
              </div>
            </div>
            <div className="mt-4 flex items-center gap-2 border-t border-white/[0.06] pt-4 text-[12px] text-slate-500">
              <CalendarDays className="h-3.5 w-3.5" aria-hidden="true" />
              Member since {formatMonthYear(user.createdAt) || '—'}
            </div>

            <form onSubmit={handleNameSubmit} className="mt-5 border-t border-white/[0.06] pt-5" noValidate>
              <label htmlFor="profile-name" className="label flex items-center gap-1.5">
                <Pencil className="h-3 w-3" aria-hidden="true" />
                Display name
              </label>
              <input
                id="profile-name"
                type="text"
                value={name}
                onChange={(event) => {
                  setName(event.target.value);
                  setNameNotice(null);
                }}
                maxLength={60}
                autoComplete="name"
                className="field"
                aria-describedby="profile-name-hint"
              />
              <p id="profile-name-hint" className="mt-1.5 text-[11.5px] leading-relaxed text-slate-500">
                Shown in the sidebar and on your dashboard. Your sign-in email cannot be changed here.
              </p>
              {nameError ? <ErrorBanner message={nameError} onDismiss={() => setNameError(null)} className="mt-3 !py-2.5 !text-[12.5px]" /> : null}
              {nameNotice ? (
                <p className="mt-3 flex items-center gap-1.5 text-[12.5px] text-emerald-300" role="status">
                  <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                  {nameNotice}
                </p>
              ) : null}
              <Button type="submit" loading={savingName} disabled={savingName} className="mt-4 w-full">
                {savingName ? 'Saving…' : 'Save display name'}
              </Button>
            </form>
          </Card>

          <Card className="p-5">
            <h3 className="flex items-center gap-2 font-display text-[15px] font-semibold text-white">
              <MessageSquareText className="h-4 w-4 text-emerald-300" aria-hidden="true" />
              AI conversations
            </h3>
            <p className="mt-2 text-[12.5px] leading-relaxed text-slate-400">
              You have <span className="font-semibold text-white">{loading && !progress ? '…' : conversations.length}</span> saved conversation{conversations.length === 1 ? '' : 's'} across your agents.
            </p>
            <Link href="/assistant" className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-300 transition hover:text-emerald-200">
              Open AI Assistant
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </Card>
        </div>

        {/* Stats */}
        <div className="min-w-0 space-y-5">
          {loadError ? <ErrorBanner message={loadError} onRetry={() => void load()} /> : null}

          {loading && !progress ? (
            <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
              {Array.from({ length: 4 }).map((_, index) => (
                <Skeleton key={index} className="h-[104px]" />
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
              <StatCard
                icon={<GraduationCap className="h-[18px] w-[18px]" aria-hidden="true" />}
                label="Lessons done"
                value={progress ? `${completedCount}/${totalLessons}` : '—'}
                detail={progress ? `${Math.round((completedCount / Math.max(totalLessons, 1)) * 100)}% of the Academy` : 'Load to see'}
              />
              <StatCard
                icon={<CheckCircle2 className="h-[18px] w-[18px]" aria-hidden="true" />}
                label="Quiz average"
                value={averageScore !== null ? `${averageScore}%` : '—'}
                detail={attempts.length > 0 ? `Best of ${attempts.length} quiz attempt${attempts.length === 1 ? '' : 's'}` : 'Take a quiz to start'}
              />
              <StatCard
                icon={<MessageSquareText className="h-[18px] w-[18px]" aria-hidden="true" />}
                label="Conversations"
                value={loading && !progress ? '…' : String(conversations.length)}
                detail="Saved to your account"
              />
              <StatCard
                icon={<Bookmark className="h-[18px] w-[18px]" aria-hidden="true" />}
                label="Bookmarks"
                value={progress ? String(bookmarkedLessons.length) : '—'}
                detail="For quick revision"
              />
            </div>
          )}

          {/* Level progress */}
          <Card className="p-5 sm:p-6">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="flex items-center gap-2 font-display text-lg font-semibold text-white">
                  <Layers className="h-4 w-4 text-emerald-300" aria-hidden="true" />
                  Progress by level
                </h2>
                <p className="mt-1 text-[12.5px] leading-relaxed text-slate-400">Four levels, 23 lessons. Pass a quiz with 2 of 3 correct to complete a lesson.</p>
              </div>
              <Link href="/academy" className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-emerald-300 hover:text-emerald-200">
                Academy
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>

            {loading && !progress ? (
              <div className="mt-5 space-y-4">
                {Array.from({ length: 4 }).map((_, index) => (
                  <div key={index}>
                    <Skeleton className="h-4 w-48" />
                    <Skeleton className="mt-2 h-2 w-full" />
                  </div>
                ))}
              </div>
            ) : (
              <div className="mt-5 space-y-5">
                {levels.map((level) => {
                  const complete = level.completed >= level.total;
                  return (
                    <div key={level.id}>
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="min-w-0">
                          <p className="text-[10.5px] font-semibold uppercase tracking-[0.16em] text-emerald-300/75">Level {level.id}</p>
                          <p className="mt-0.5 text-sm font-medium text-slate-100">{level.name}</p>
                        </div>
                        <div className="flex items-center gap-2.5">
                          <span className="text-xs tabular-nums text-slate-400">{level.completed}/{level.total}</span>
                          {complete ? (
                            <Badge tone="emerald"><CheckCircle2 className="h-3 w-3" aria-hidden="true" /> Complete</Badge>
                          ) : level.nextLesson ? (
                            <Link
                              href={`/academy/${level.nextLesson.slug}`}
                              className="inline-flex items-center gap-1 rounded-lg border border-emerald-400/25 bg-emerald-400/[0.07] px-2.5 py-1 text-[11.5px] font-semibold text-emerald-200 transition hover:bg-emerald-400/[0.14]"
                            >
                              {level.completed > 0 ? 'Continue' : 'Start'}
                              <ArrowRight className="h-3 w-3" aria-hidden="true" />
                            </Link>
                          ) : null}
                        </div>
                      </div>
                      <div className="mt-2.5 flex items-center gap-3">
                        <ProgressBar value={level.percent} />
                        <span className="w-9 shrink-0 text-right text-[11px] tabular-nums text-slate-500">{level.percent}%</span>
                      </div>
                      {level.nextLesson ? (
                        <p className="mt-1.5 truncate text-[11.5px] text-slate-500">Next: {level.nextLesson.title}</p>
                      ) : null}
                    </div>
                  );
                })}
              </div>
            )}
          </Card>

          <div className="grid gap-5 md:grid-cols-2">
            {/* Recent completions */}
            <Card className="p-5 sm:p-6">
              <h2 className="flex items-center gap-2 font-display text-lg font-semibold text-white">
                <Clock3 className="h-4 w-4 text-emerald-300" aria-hidden="true" />
                Completed lessons
              </h2>
              {loading && !progress ? (
                <div className="mt-4 space-y-3">
                  <Skeleton className="h-11" />
                  <Skeleton className="h-11" />
                  <Skeleton className="h-11" />
                </div>
              ) : recentCompleted.length === 0 ? (
                <div className="mt-4 rounded-xl border border-dashed border-white/[0.09] px-4 py-5 text-center">
                  <p className="text-[13px] text-slate-300">No completed lessons yet.</p>
                  <p className="mt-1 text-xs leading-relaxed text-slate-500">Finish a lesson quiz with 2 of 3 correct and it will appear here.</p>
                  <Link href="/academy" className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-300 hover:text-emerald-200">
                    Browse the Academy
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                </div>
              ) : (
                <ul className="mt-4 space-y-2">
                  {recentCompleted.map((attempt) => {
                    const lesson = getLesson(attempt.lessonSlug);
                    const percent = attempt.quizTotal > 0 ? Math.round((attempt.quizScore / attempt.quizTotal) * 100) : 0;
                    return (
                      <li key={attempt.lessonSlug}>
                        <Link
                          href={`/academy/${attempt.lessonSlug}`}
                          className="group flex items-center justify-between gap-3 rounded-xl border border-white/[0.05] bg-white/[0.02] px-3.5 py-2.5 transition hover:border-emerald-400/20 hover:bg-emerald-400/[0.04]"
                        >
                          <span className="min-w-0">
                            <span className="block truncate text-[13px] font-medium text-slate-200 group-hover:text-white">{lesson?.title ?? attempt.lessonSlug}</span>
                            <span className="mt-0.5 block text-[11px] text-slate-500">{formatDate(attempt.completedAt ?? attempt.updatedAt)}</span>
                          </span>
                          <span className="shrink-0 rounded-full border border-emerald-400/20 bg-emerald-400/[0.08] px-2.5 py-0.5 font-mono text-[11px] text-emerald-300">{percent}%</span>
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              )}
              {progress && completedCount > recentCompleted.length && recentCompleted.length > 0 ? (
                <p className="mt-3 text-[11px] text-slate-500">Showing the {recentCompleted.length} most recent of {completedCount} completed lessons.</p>
              ) : null}
            </Card>

            {/* Bookmarks */}
            <Card className="p-5 sm:p-6">
              <h2 className="flex items-center gap-2 font-display text-lg font-semibold text-white">
                <Bookmark className="h-4 w-4 text-emerald-300" aria-hidden="true" />
                Bookmarked lessons
              </h2>
              {loading && !progress ? (
                <div className="mt-4 space-y-3">
                  <Skeleton className="h-11" />
                  <Skeleton className="h-11" />
                  <Skeleton className="h-11" />
                </div>
              ) : bookmarkedLessons.length === 0 ? (
                <div className="mt-4 rounded-xl border border-dashed border-white/[0.09] px-4 py-5 text-center">
                  <p className="text-[13px] text-slate-300">No bookmarks yet.</p>
                  <p className="mt-1 text-xs leading-relaxed text-slate-500">Open any lesson and select “Bookmark” to save it for revision.</p>
                </div>
              ) : (
                <ul className="mt-4 space-y-2">
                  {bookmarkedLessons.map((lesson) => (
                    <li key={lesson.slug}>
                      <Link
                        href={`/academy/${lesson.slug}`}
                        className="group flex items-center justify-between gap-3 rounded-xl border border-white/[0.05] bg-white/[0.02] px-3.5 py-2.5 transition hover:border-emerald-400/20 hover:bg-emerald-400/[0.04]"
                      >
                        <span className="min-w-0">
                          <span className="block truncate text-[13px] font-medium text-slate-200 group-hover:text-white">{lesson.title}</span>
                          <span className="mt-0.5 block text-[11px] text-slate-500">Level {lesson.level} · {lesson.minutes} min</span>
                        </span>
                        <ArrowRight className="h-3.5 w-3.5 shrink-0 text-slate-600 transition group-hover:text-emerald-300" aria-hidden="true" />
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </Card>
          </div>

          <p className="text-center text-[11px] text-slate-600">
            {loading ? 'Refreshing your stats…' : `${ALL_LESSONS.length} lessons available · progress is saved to your account.`}
          </p>
        </div>
      </div>
    </div>
  );
}

function StatCard({ icon, label, value, detail }: { icon: React.ReactNode; label: string; value: string; detail: string }) {
  return (
    <Card className="p-4 sm:p-5">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[10px] font-semibold uppercase leading-tight tracking-[0.1em] text-slate-500">{label}</span>
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-emerald-400/20 bg-emerald-400/[0.07] text-emerald-300">{icon}</span>
      </div>
      <p className="mt-3 font-display text-2xl font-semibold tracking-tight text-white">{value}</p>
      <p className="mt-1 text-[11.5px] leading-snug text-slate-500">{detail}</p>
    </Card>
  );
}
