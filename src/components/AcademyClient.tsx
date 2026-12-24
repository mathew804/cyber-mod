'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, BookOpen, CheckCircle2, Clock, Search, Star, Target } from 'lucide-react';
import { Badge, EmptyState, ErrorBanner, PageHeader, ProgressBar, Skeleton, buttonClass } from '@/components/ui';
import { ALL_LESSONS, LEVELS, TOTAL_LESSONS, levelProgress, nextLessonFor, xpForLevel } from '@/lib/academy';
import { cn } from '@/lib/utils';

interface ProgressResponse {
  totalLessons: number;
  attempts: { lessonSlug: string; completed: boolean; quizScore: number; quizTotal: number }[];
  completedSlugs: string[];
  bookmarkSlugs: string[];
}

type Tab = 'all' | 'todo' | 'completed' | 'bookmarked';

const TABS: { id: Tab; label: string }[] = [
  { id: 'all', label: 'All lessons' },
  { id: 'todo', label: 'Not completed' },
  { id: 'completed', label: 'Completed' },
  { id: 'bookmarked', label: 'Bookmarked' }
];

export function AcademyClient() {
  const [progress, setProgress] = useState<ProgressResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [bookmarkError, setBookmarkError] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [tab, setTab] = useState<Tab>('all');
  const [busyBookmark, setBusyBookmark] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch('/api/progress', { cache: 'no-store' });
      if (!response.ok) throw new Error('Could not load your learning progress.');
      setProgress((await response.json()) as ProgressResponse);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : 'Could not load your learning progress.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const completedSet = useMemo(() => new Set(progress?.completedSlugs ?? []), [progress]);
  const bookmarkSet = useMemo(() => new Set(progress?.bookmarkSlugs ?? []), [progress]);
  const attemptsBySlug = useMemo(() => new Map((progress?.attempts ?? []).map((attempt) => [attempt.lessonSlug, attempt])), [progress]);
  const levels = useMemo(() => levelProgress(progress?.completedSlugs ?? []), [progress]);
  const nextLesson = useMemo(() => nextLessonFor(progress?.completedSlugs ?? []), [progress]);
  const completedCount = completedSet.size;
  const overallPercent = Math.round((completedCount / TOTAL_LESSONS) * 100);

  const normalizedQuery = query.trim().toLowerCase();
  const filteredLevels = LEVELS.map((level) => ({
    ...level,
    percent: levels.find((item) => item.id === level.id)?.percent ?? 0,
    lessons: level.lessons.filter((lesson) => {
      const matchesQuery =
        !normalizedQuery ||
        lesson.title.toLowerCase().includes(normalizedQuery) ||
        lesson.summary.toLowerCase().includes(normalizedQuery) ||
        level.name.toLowerCase().includes(normalizedQuery);
      const matchesTab =
        tab === 'all' ||
        (tab === 'todo' && !completedSet.has(lesson.slug)) ||
        (tab === 'completed' && completedSet.has(lesson.slug)) ||
        (tab === 'bookmarked' && bookmarkSet.has(lesson.slug));
      return matchesQuery && matchesTab;
    })
  })).filter((level) => level.lessons.length > 0);

  async function toggleBookmark(slug: string) {
    if (busyBookmark) return;
    setBusyBookmark(slug);
    setBookmarkError(null);
    try {
      const response = await fetch('/api/bookmarks', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ lessonSlug: slug })
      });
      const data = (await response.json()) as { bookmarked?: boolean; error?: string };
      if (!response.ok || typeof data.bookmarked !== 'boolean') throw new Error(data.error || 'Could not update the bookmark.');
      setProgress((prev) => {
        if (!prev) return prev;
        const next = new Set(prev.bookmarkSlugs);
        if (data.bookmarked) next.add(slug);
        else next.delete(slug);
        return { ...prev, bookmarkSlugs: Array.from(next) };
      });
    } catch (bookmarkFailure) {
      setBookmarkError(bookmarkFailure instanceof Error ? bookmarkFailure.message : 'Could not update the bookmark.');
    } finally {
      setBusyBookmark(null);
    }
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 md:px-6 lg:px-8 lg:py-8">
      <PageHeader
        eyebrow="Cybersecurity Learning Academy"
        title="Learn the craft. Prove it in the lab."
        description="Four levels, 23 focused lessons. Each one gives you the explanation, a practical example, commands where they fit, a safe lab, common mistakes and a scored quiz. Pass with 2 of 3 correct to complete a lesson."
        actions={
          <Link href={`/academy/${nextLesson.slug}`} className={buttonClass('primary', 'md')}>
            <BookOpen className="h-4 w-4" aria-hidden="true" />
            {completedCount === 0 ? 'Start first lesson' : 'Continue learning'}
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        }
      />

      {error ? <ErrorBanner message={error} onRetry={() => void load()} className="mb-5" /> : null}
      {bookmarkError ? <ErrorBanner message={bookmarkError} onDismiss={() => setBookmarkError(null)} className="mb-5" /> : null}

      {/* Overall progress */}
      <section className="glass-card relative overflow-hidden p-5 sm:p-6">
        <div className="pointer-events-none absolute -right-16 -top-20 h-56 w-56 rounded-full bg-emerald-400/10 blur-3xl" aria-hidden="true" />
        <div className="relative flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2.5">
              <h2 className="font-display text-lg font-semibold text-white">Your academy progress</h2>
              {loading ? <span className="text-[11px] text-slate-500">Loading…</span> : <Badge tone="emerald">{overallPercent}% complete</Badge>}
            </div>
            <p className="mt-1.5 text-[13px] text-slate-400">
              {completedCount} of {TOTAL_LESSONS} lessons completed{progress ? ` · ${progress.bookmarkSlugs.length} bookmarked` : ''}.
              {completedCount === TOTAL_LESSONS ? ' You finished the whole academy — revisit any lesson to sharpen your skills.' : ` Next up: ${nextLesson.title}.`}
            </p>
            <ProgressBar value={overallPercent} className="mt-4 h-2 max-w-2xl" />
          </div>
          <div className="grid shrink-0 grid-cols-2 gap-2.5 sm:grid-cols-4 lg:w-[440px]">
            {levels.map((level) => (
              <div key={level.id} className="rounded-xl border border-white/[0.06] bg-white/[0.025] px-3 py-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10.5px] font-semibold uppercase tracking-[0.12em] text-slate-500">L{level.id}</span>
                  <span className="text-[11px] font-medium text-slate-300">{level.completed}/{level.total}</span>
                </div>
                <p className="mt-1 truncate text-[12px] font-medium text-slate-200">{level.name}</p>
                <ProgressBar value={level.percent} className="mt-2 h-1" />
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Search + tabs */}
      <section className="mt-5 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="relative w-full lg:max-w-sm">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" aria-hidden="true" />
          <label htmlFor="academy-search" className="sr-only">Search lessons</label>
          <input
            id="academy-search"
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search lessons, topics or levels…"
            className="field pl-10"
          />
        </div>
        <div className="flex flex-wrap items-center gap-2" role="tablist" aria-label="Filter lessons">
          {TABS.map((item) => {
            const count =
              item.id === 'all'
                ? TOTAL_LESSONS
                : item.id === 'todo'
                  ? TOTAL_LESSONS - completedCount
                  : item.id === 'completed'
                    ? completedCount
                    : bookmarkSet.size;
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={tab === item.id}
                onClick={() => setTab(item.id)}
                className={cn(
                  'inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-medium transition',
                  tab === item.id
                    ? 'border-emerald-400/35 bg-emerald-400/[0.12] text-emerald-100'
                    : 'border-white/[0.08] bg-white/[0.025] text-slate-400 hover:border-white/[0.16] hover:text-slate-200'
                )}
              >
                {item.label}
                <span className={cn('rounded-full px-1.5 py-0.5 text-[10px]', tab === item.id ? 'bg-emerald-400/15 text-emerald-200' : 'bg-white/[0.06] text-slate-500')}>{count}</span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Levels */}
      <div className="mt-6 space-y-9">
        {filteredLevels.length === 0 ? (
          <EmptyState
            title="No lessons match these filters"
            description="Try a different search word or switch back to all lessons."
            action={
              <button
                type="button"
                onClick={() => {
                  setQuery('');
                  setTab('all');
                }}
                className={buttonClass('secondary', 'sm')}
              >
                Clear filters
              </button>
            }
          />
        ) : (
          filteredLevels.map((level) => (
            <section key={level.id} aria-labelledby={`level-${level.id}-heading`}>
              <div className="mb-4 flex items-start gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-emerald-400/20 bg-emerald-400/[0.07] font-display text-sm font-bold text-emerald-300">
                  {level.id}
                </span>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 id={`level-${level.id}-heading`} className="font-display text-xl font-semibold tracking-tight text-white">
                      {level.label}: {level.name}
                    </h2>
                    <Badge tone={level.id === 4 ? 'lime' : 'slate'}>{level.percent}% done</Badge>
                  </div>
                  <p className="mt-1 max-w-3xl text-[13px] leading-relaxed text-slate-400">{level.description}</p>
                </div>
              </div>

              <div className="grid gap-4 md:grid-cols-2 2xl:grid-cols-3">
                {level.lessons.map((lesson) => {
                  const completed = completedSet.has(lesson.slug);
                  const bookmarked = bookmarkSet.has(lesson.slug);
                  const attempt = attemptsBySlug.get(lesson.slug);
                  const number = ALL_LESSONS.findIndex((item) => item.slug === lesson.slug) + 1;
                  return (
                    <article key={lesson.slug} className="glass-card glass-card-hover relative flex flex-col p-5">
                      <div className="flex items-center justify-between gap-2 pr-9">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono text-[10.5px] text-slate-500">LESSON {String(number).padStart(2, '0')}</span>
                          {completed ? (
                            <Badge tone="emerald"><CheckCircle2 className="h-3 w-3" aria-hidden="true" /> Completed</Badge>
                          ) : attempt ? (
                            <Badge tone="amber"><Target className="h-3 w-3" aria-hidden="true" /> In progress</Badge>
                          ) : null}
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => void toggleBookmark(lesson.slug)}
                        disabled={busyBookmark === lesson.slug}
                        className={cn(
                          'absolute right-3.5 top-3.5 rounded-lg p-1.5 transition disabled:opacity-50',
                          bookmarked ? 'bg-amber-400/10 text-amber-300 hover:bg-amber-400/20' : 'text-slate-500 hover:bg-white/[0.06] hover:text-amber-200'
                        )}
                        aria-label={bookmarked ? `Remove bookmark from ${lesson.title}` : `Bookmark ${lesson.title}`}
                        aria-pressed={bookmarked}
                        title={bookmarked ? 'Remove bookmark' : 'Bookmark lesson'}
                      >
                        <Star className={cn('h-4 w-4', bookmarked ? 'fill-current' : '')} aria-hidden="true" />
                      </button>

                      <h3 className="mt-3 font-display text-[18px] font-semibold leading-snug tracking-tight text-white">
                        <Link href={`/academy/${lesson.slug}`} className="transition hover:text-emerald-200">
                          {lesson.title}
                        </Link>
                      </h3>
                      <p className="mt-2 text-[13px] leading-relaxed text-slate-400">{lesson.summary}</p>

                      <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[11.5px] text-slate-500">
                        <span className="inline-flex items-center gap-1.5"><Clock className="h-3.5 w-3.5" aria-hidden="true" /> {lesson.minutes} min</span>
                        <span>{xpForLevel(lesson.level)} XP</span>
                        <span>{lesson.quiz.length} quiz questions</span>
                        {attempt && attempt.quizTotal > 0 ? <span className="text-slate-400">Best: {attempt.quizScore}/{attempt.quizTotal}</span> : null}
                      </div>

                      <div className="mt-5 flex items-center justify-between border-t border-white/[0.06] pt-4">
                        <span className="text-[11px] text-slate-600">{level.label} · {level.name}</span>
                        <Link
                          href={`/academy/${lesson.slug}`}
                          className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-300 transition hover:text-emerald-200"
                        >
                          {completed ? 'Review lesson' : attempt ? 'Continue lesson' : 'Open lesson'}
                          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                        </Link>
                      </div>
                    </article>
                  );
                })}
              </div>
            </section>
          ))
        )}
      </div>

      {loading && !progress ? (
        <div className="mt-6 grid gap-4 md:grid-cols-2">
          <Skeleton className="h-16 w-full" />
          <Skeleton className="h-16 w-full" />
        </div>
      ) : null}

      <p className="mt-8 text-center text-[11.5px] leading-relaxed text-slate-600">
        All labs use systems you own or are authorized to test. Never practice on public systems, school networks or accounts that are not yours.
      </p>
    </div>
  );
}

