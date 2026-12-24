'use client';

import { useCallback, useEffect, useState, type FormEvent } from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ChevronRight,
  Clock,
  FlaskConical,
  ListChecks,
  RotateCcw,
  ShieldAlert,
  Star,
  Target,
  XCircle
} from 'lucide-react';
import { CodeBlock } from '@/components/CodeBlock';
import { Badge, Button, Card, ErrorBanner, InfoBanner, ProgressBar, Skeleton, buttonClass } from '@/components/ui';
import type { Lesson } from '@/lib/academy';
import { xpForLevel } from '@/lib/academy';
import { cn } from '@/lib/utils';

interface Attempt {
  completed: boolean;
  quizScore: number;
  quizTotal: number;
  completedAt: string | null;
}

interface ProgressResponse {
  attempts: { lessonSlug: string; completed: boolean; quizScore: number; quizTotal: number; completedAt: string | null }[];
  completedSlugs: string[];
  bookmarkSlugs: string[];
}

interface QuizResult {
  score: number;
  total: number;
  passed: boolean;
  newlyCompleted: boolean;
  bestScore: number;
  bestTotal: number;
}

export function LessonClient({
  lesson,
  levelLabel,
  levelName,
  previous,
  next
}: {
  lesson: Lesson;
  levelLabel: string;
  levelName: string;
  previous: { slug: string; title: string } | null;
  next: { slug: string; title: string } | null;
}) {
  const [attempt, setAttempt] = useState<Attempt | null>(null);
  const [bookmarked, setBookmarked] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [quizResult, setQuizResult] = useState<QuizResult | null>(null);
  const [bookmarkBusy, setBookmarkBusy] = useState(false);
  const [bookmarkError, setBookmarkError] = useState<string | null>(null);

  const loadProgress = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const response = await fetch('/api/progress', { cache: 'no-store' });
      if (!response.ok) throw new Error('Could not load your progress for this lesson.');
      const data = (await response.json()) as ProgressResponse;
      const found = data.attempts.find((item) => item.lessonSlug === lesson.slug);
      setAttempt(found ? { completed: found.completed, quizScore: found.quizScore, quizTotal: found.quizTotal, completedAt: found.completedAt } : null);
      setBookmarked(data.bookmarkSlugs.includes(lesson.slug));
    } catch (error) {
      setLoadError(error instanceof Error ? error.message : 'Could not load your progress for this lesson.');
    } finally {
      setLoading(false);
    }
  }, [lesson.slug]);

  useEffect(() => {
    void loadProgress();
  }, [loadProgress]);

  const totalQuestions = lesson.quiz.length;
  const answeredCount = Object.keys(answers).length;
  const allAnswered = answeredCount === totalQuestions;

  function selectAnswer(questionIndex: number, optionIndex: number) {
    if (submitted) return;
    setAnswers((prev) => ({ ...prev, [questionIndex]: optionIndex }));
  }

  async function handleQuizSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitted || submitting || !allAnswered) return;
    setSaveError(null);
    const score = lesson.quiz.reduce((sum, question, index) => sum + (answers[index] === question.answer ? 1 : 0), 0);
    setSubmitting(true);
    try {
      const response = await fetch('/api/progress', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ lessonSlug: lesson.slug, score, total: totalQuestions })
      });
      let data: {
        error?: string;
        completed?: boolean;
        newlyCompleted?: boolean;
        quizScore?: number;
        quizTotal?: number;
        completedAt?: string | null;
        attempt?: { score: number; total: number; passed: boolean };
      } = {};
      try {
        data = (await response.json()) as typeof data;
      } catch {
        // ignore
      }
      if (!response.ok || !data.attempt) throw new Error(data.error || 'Could not save your quiz result. Please try again.');

      setQuizResult({
        score,
        total: totalQuestions,
        passed: data.attempt.passed,
        newlyCompleted: Boolean(data.newlyCompleted),
        bestScore: data.quizScore ?? score,
        bestTotal: data.quizTotal ?? totalQuestions
      });
      setSubmitted(true);
      setAttempt({
        completed: Boolean(data.completed),
        quizScore: data.quizScore ?? score,
        quizTotal: data.quizTotal ?? totalQuestions,
        completedAt: data.completedAt ?? null
      });
    } catch (error) {
      setSaveError(error instanceof Error ? error.message : 'Could not save your quiz result. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  function retryQuiz() {
    setAnswers({});
    setSubmitted(false);
    setQuizResult(null);
    setSaveError(null);
  }

  async function toggleBookmark() {
    if (bookmarkBusy) return;
    setBookmarkBusy(true);
    setBookmarkError(null);
    try {
      const response = await fetch('/api/bookmarks', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ lessonSlug: lesson.slug })
      });
      const data = (await response.json()) as { bookmarked?: boolean; error?: string };
      if (!response.ok || typeof data.bookmarked !== 'boolean') throw new Error(data.error || 'Could not update the bookmark.');
      setBookmarked(data.bookmarked);
    } catch (error) {
      setBookmarkError(error instanceof Error ? error.message : 'Could not update the bookmark.');
    } finally {
      setBookmarkBusy(false);
    }
  }

  const passedBefore = Boolean(attempt?.completed);
  const hasCommands = Boolean(lesson.commands && lesson.commands.length > 0);
  const labNumber = hasCommands ? '04' : '03';
  const mistakesNumber = hasCommands ? '05' : '04';
  const quizNumber = hasCommands ? '06' : '05';

  return (
    <div className="mx-auto max-w-4xl px-4 py-6 md:px-6 lg:px-8 lg:py-8">
      <nav className="flex flex-wrap items-center gap-1.5 text-xs text-slate-500" aria-label="Breadcrumb">
        <Link href="/academy" className="inline-flex items-center gap-1.5 transition hover:text-emerald-200">
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          Academy
        </Link>
        <ChevronRight className="h-3.5 w-3.5 text-slate-700" aria-hidden="true" />
        <span>{levelLabel} · {levelName}</span>
      </nav>

      <header className="mt-4">
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone={lesson.level === 4 ? 'lime' : 'emerald'}>{levelLabel} · {levelName}</Badge>
          {passedBefore ? (
            <Badge tone="emerald"><CheckCircle2 className="h-3 w-3" aria-hidden="true" /> Completed{attempt && attempt.quizTotal > 0 ? ` · best ${attempt.quizScore}/${attempt.quizTotal}` : ''}</Badge>
          ) : attempt ? (
            <Badge tone="amber"><Target className="h-3 w-3" aria-hidden="true" /> In progress</Badge>
          ) : null}
        </div>
        <div className="mt-3 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0">
            <h1 className="font-display text-3xl font-semibold tracking-tight text-white sm:text-4xl">{lesson.title}</h1>
            <p className="mt-3 max-w-2xl text-[15px] leading-relaxed text-slate-400">{lesson.summary}</p>
          </div>
          <button
            type="button"
            onClick={() => void toggleBookmark()}
            disabled={bookmarkBusy}
            className={cn(
              'inline-flex h-10 shrink-0 items-center gap-2 rounded-xl border px-3.5 text-xs font-medium transition disabled:opacity-50',
              bookmarked ? 'border-amber-400/30 bg-amber-400/10 text-amber-200' : 'border-white/10 bg-white/[0.03] text-slate-300 hover:border-amber-400/25 hover:text-amber-200'
            )}
            aria-pressed={bookmarked}
          >
            <Star className={cn('h-4 w-4', bookmarked ? 'fill-current' : '')} aria-hidden="true" />
            {bookmarked ? 'Bookmarked' : 'Bookmark'}
          </button>
        </div>
        <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-slate-400">
          <span className="inline-flex items-center gap-1.5"><Clock className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" /> {lesson.minutes} minutes</span>
          <span className="inline-flex items-center gap-1.5"><BookOpen className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" /> {xpForLevel(lesson.level)} XP</span>
          <span className="inline-flex items-center gap-1.5"><ListChecks className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" /> {totalQuestions} quiz questions</span>
          <span className="inline-flex items-center gap-1.5"><FlaskConical className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" /> 1 hands-on lab</span>
        </div>
      </header>

      {loadError ? <ErrorBanner message={loadError} onRetry={() => void loadProgress()} className="mt-5" /> : null}
      {bookmarkError ? <ErrorBanner message={bookmarkError} onDismiss={() => setBookmarkError(null)} className="mt-5" /> : null}

      {passedBefore ? (
        <div className="mt-5">
          <ProgressBar value={100} className="h-1.5" />
          <p className="mt-2 text-[11.5px] text-emerald-300/90">Lesson completed. You can retake the quiz any time to improve your best score.</p>
        </div>
      ) : null}

      {/* Objectives */}
      <Card className="mt-6 border-emerald-400/15 p-5 sm:p-6">
        <h2 className="flex items-center gap-2 font-display text-base font-semibold text-white">
          <Target className="h-4 w-4 text-emerald-300" aria-hidden="true" />
          What you will learn
        </h2>
        <ul className="mt-3 grid gap-2.5 sm:grid-cols-1">
          {lesson.objectives.map((objective) => (
            <li key={objective} className="flex items-start gap-2.5 text-sm leading-relaxed text-slate-300">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" aria-hidden="true" />
              {objective}
            </li>
          ))}
        </ul>
      </Card>

      {/* 1. Explanation */}
      <section className="mt-9" aria-labelledby="explanation-heading">
        <SectionHeading number="01" id="explanation-heading" title="Explanation" />
        <div className="mt-4 space-y-4 text-[15px] leading-[1.8] text-slate-300">
          {lesson.explanation.map((paragraph, index) => (
            <p key={index}>{paragraph}</p>
          ))}
        </div>
      </section>

      {/* 2. Example */}
      <section className="mt-10" aria-labelledby="example-heading">
        <SectionHeading number="02" id="example-heading" title="Practical example" />
        <div className="mt-4">
          <h3 className="font-display text-base font-semibold text-slate-100">{lesson.example.title}</h3>
          <p className="mt-1.5 text-sm leading-relaxed text-slate-400">{lesson.example.description}</p>
          <CodeBlock code={lesson.example.code} language={lesson.example.language} label={`${lesson.example.language} · example`} className="mt-3" />
        </div>
      </section>

      {/* 3. Commands */}
      {lesson.commands && lesson.commands.length > 0 ? (
        <section className="mt-10" aria-labelledby="commands-heading">
          <SectionHeading number="03" id="commands-heading" title="Commands to remember" />
          <div className="mt-4 space-y-3">
            {lesson.commands.map((item) => (
              <div key={item.command} className="rounded-2xl border border-white/[0.07] bg-white/[0.02] p-3.5 sm:p-4">
                <CodeBlock code={item.command} language="bash" label="command" />
                <p className="mt-2.5 text-[13px] leading-relaxed text-slate-400">{item.description}</p>
              </div>
            ))}
          </div>
        </section>
      ) : null}

      {/* 4. Lab */}
      <section className="mt-10" aria-labelledby="lab-heading">
                  <SectionHeading number={labNumber} id="lab-heading" title="Lab exercise" />
        <Card className="mt-4 border-emerald-400/15 p-5 sm:p-6">
          <div className="flex items-start gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-emerald-400/25 bg-emerald-400/[0.08] text-emerald-300">
              <FlaskConical className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <h3 className="font-display text-base font-semibold text-white">{lesson.lab.title}</h3>
              <p className="mt-1 text-[12px] font-medium uppercase tracking-[0.12em] text-emerald-300/80">Hands-on practice</p>
            </div>
          </div>
          <ol className="mt-4 space-y-3">
            {lesson.lab.steps.map((step, index) => (
              <li key={index} className="flex items-start gap-3 text-sm leading-relaxed text-slate-300">
                <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-emerald-400/25 bg-emerald-400/[0.08] font-mono text-[11px] font-semibold text-emerald-300">
                  {index + 1}
                </span>
                <span>{step}</span>
              </li>
            ))}
          </ol>
          <div className="mt-5 flex items-start gap-2.5 rounded-xl border border-amber-400/20 bg-amber-400/[0.06] px-4 py-3 text-[12.5px] leading-relaxed text-amber-100/90">
            <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" aria-hidden="true" />
            <span><span className="font-semibold text-amber-200">Safety and scope:</span> {lesson.lab.safety}</span>
          </div>
        </Card>
      </section>

      {/* 5. Mistakes */}
      <section className="mt-10" aria-labelledby="mistakes-heading">
        <SectionHeading number={mistakesNumber} id="mistakes-heading" title="Common mistakes" />
        <ul className="mt-4 space-y-2.5">
          {lesson.mistakes.map((mistake) => (
            <li key={mistake} className="flex items-start gap-3 rounded-xl border border-white/[0.06] bg-white/[0.02] px-4 py-3 text-sm leading-relaxed text-slate-300">
              <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400/80" aria-hidden="true" />
              <span>{mistake}</span>
            </li>
          ))}
        </ul>
      </section>

      {/* 6. Quiz */}
      <section className="mt-10" aria-labelledby="quiz-heading">
        <SectionHeading number={quizNumber} id="quiz-heading" title="Quiz and completion" />
        <InfoBanner className="mt-4">
          Answer all {totalQuestions} questions, then submit. You need <span className="font-semibold text-white">2 of 3 correct</span> to complete this lesson. Your best score is saved to your account.
        </InfoBanner>

        <form onSubmit={handleQuizSubmit} className="mt-4 space-y-4">
          {lesson.quiz.map((question, questionIndex) => {
            const selected = answers[questionIndex];
            const isCorrect = selected === question.answer;
            return (
              <Card key={questionIndex} className={cn('p-5', submitted && isCorrect ? 'border-emerald-400/25' : submitted ? 'border-rose-400/20' : '')}>
                <div className="flex items-start justify-between gap-3">
                  <h3 className="font-display text-[15.5px] font-semibold leading-snug text-white">
                    <span className="mr-2 font-mono text-xs text-emerald-400">Q{questionIndex + 1}.</span>
                    {question.question}
                  </h3>
                  {submitted ? (
                    isCorrect ? <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-400" aria-label="Correct" /> : <XCircle className="mt-0.5 h-5 w-5 shrink-0 text-rose-400" aria-label="Incorrect" />
                  ) : null}
                </div>
                <fieldset className="mt-3.5 space-y-2" disabled={submitted || submitting}>
                  <legend className="sr-only">{question.question}</legend>
                  {question.options.map((option, optionIndex) => {
                    const isSelected = selected === optionIndex;
                    const isAnswer = optionIndex === question.answer;
                    let optionClass = 'border-white/[0.08] bg-white/[0.02] text-slate-300 hover:border-emerald-400/25 hover:bg-emerald-400/[0.04]';
                    if (!submitted && isSelected) optionClass = 'border-emerald-400/45 bg-emerald-400/[0.09] text-emerald-50';
                    if (submitted && isAnswer) optionClass = 'border-emerald-400/40 bg-emerald-400/[0.09] text-emerald-50';
                    if (submitted && isSelected && !isAnswer) optionClass = 'border-rose-400/40 bg-rose-500/[0.08] text-rose-100';
                    return (
                      <label
                        key={optionIndex}
                        className={cn('flex cursor-pointer items-start gap-3 rounded-xl border px-3.5 py-2.5 text-sm leading-relaxed transition', optionClass, submitted ? 'cursor-default' : '')}
                      >
                        <input
                          type="radio"
                          name={`quiz-${lesson.slug}-${questionIndex}`}
                          value={optionIndex}
                          checked={isSelected}
                          onChange={() => selectAnswer(questionIndex, optionIndex)}
                          className="mt-1 h-4 w-4 shrink-0 accent-emerald-500"
                        />
                        <span>{option}</span>
                      </label>
                    );
                  })}
                </fieldset>
                {submitted ? (
                  <div className={cn('mt-3 rounded-xl border px-3.5 py-3 text-[13px] leading-relaxed', isCorrect ? 'border-emerald-400/20 bg-emerald-400/[0.05] text-emerald-100/90' : 'border-amber-400/20 bg-amber-400/[0.05] text-amber-100/90')}>
                    <span className="font-semibold">{isCorrect ? 'Correct. ' : `Not quite. The correct answer is “${question.options[question.answer]}”. `}</span>
                    {question.explanation}
                  </div>
                ) : null}
              </Card>
            );
          })}

          {quizResult ? (
            <div
              role="status"
              className={cn(
                'rounded-2xl border p-5',
                quizResult.passed ? 'border-emerald-400/30 bg-emerald-400/[0.07]' : 'border-amber-400/25 bg-amber-400/[0.06]'
              )}
            >
              <div className="flex items-start gap-3">
                {quizResult.passed ? (
                  <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-300" aria-hidden="true" />
                ) : (
                  <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-300" aria-hidden="true" />
                )}
                <div>
                  <h3 className="font-display text-lg font-semibold text-white">
                    {quizResult.passed ? (quizResult.newlyCompleted ? 'Lesson complete!' : 'Well done — quiz passed') : 'Almost there'}
                  </h3>
                  <p className="mt-1 text-sm leading-relaxed text-slate-300">
                    You scored <span className="font-semibold text-white">{quizResult.score} of {quizResult.total}</span>.
                    {quizResult.passed
                      ? quizResult.newlyCompleted
                        ? ' This lesson is now marked complete and added to your dashboard progress.'
                        : ' You have already completed this lesson. Your best score is saved.'
                      : ' You need 2 of 3 correct to complete this lesson. Read the explanations above, then try again.'}
                  </p>
                  <div className="mt-3 flex flex-wrap items-center gap-2.5">
                    <button type="button" onClick={retryQuiz} className={buttonClass(quizResult.passed ? 'secondary' : 'primary', 'sm')}>
                      <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                      Try again
                    </button>
                    {quizResult.passed && next ? (
                      <Link href={`/academy/${next.slug}`} className={buttonClass('primary', 'sm')}>
                        Next lesson
                        <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </Link>
                    ) : null}
                    <Link href="/academy" className="text-xs font-medium text-slate-400 underline-offset-4 transition hover:text-white hover:underline">
                      Back to academy
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          ) : null}

          {saveError ? <ErrorBanner message={saveError} onDismiss={() => setSaveError(null)} /> : null}

          {!submitted ? (
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-xs text-slate-500" aria-live="polite">
                {answeredCount} of {totalQuestions} questions answered{loading ? ' · loading saved progress…' : ''}
              </p>
              <Button type="submit" size="lg" loading={submitting} disabled={!allAnswered || submitting}>
                {submitting ? 'Saving result…' : 'Submit quiz'}
                {!submitting ? <ArrowRight className="h-4 w-4" aria-hidden="true" /> : null}
              </Button>
            </div>
          ) : null}
        </form>
      </section>

      {/* Prev / next */}
      <nav className="mt-10 grid gap-3 border-t border-white/[0.06] pt-6 sm:grid-cols-2" aria-label="Lesson navigation">
        {previous ? (
          <Link href={`/academy/${previous.slug}`} className="glass-card glass-card-hover group flex items-center gap-3 p-4">
            <ArrowLeft className="h-4 w-4 shrink-0 text-slate-500 transition group-hover:text-emerald-300" aria-hidden="true" />
            <span className="min-w-0">
              <span className="block text-[10.5px] font-semibold uppercase tracking-[0.16em] text-slate-500">Previous lesson</span>
              <span className="mt-0.5 block truncate text-sm font-medium text-slate-200">{previous.title}</span>
            </span>
          </Link>
        ) : (
          <Link href="/academy" className="glass-card glass-card-hover flex items-center gap-3 p-4">
            <ArrowLeft className="h-4 w-4 shrink-0 text-slate-500" aria-hidden="true" />
            <span>
              <span className="block text-[10.5px] font-semibold uppercase tracking-[0.16em] text-slate-500">Back to</span>
              <span className="mt-0.5 block text-sm font-medium text-slate-200">All learning paths</span>
            </span>
          </Link>
        )}
        {next ? (
          <Link href={`/academy/${next.slug}`} className="glass-card glass-card-hover group flex items-center justify-end gap-3 p-4 text-right">
            <span className="min-w-0">
              <span className="block text-[10.5px] font-semibold uppercase tracking-[0.16em] text-slate-500">Next lesson</span>
              <span className="mt-0.5 block truncate text-sm font-medium text-slate-200">{next.title}</span>
            </span>
            <ArrowRight className="h-4 w-4 shrink-0 text-slate-500 transition group-hover:translate-x-0.5 group-hover:text-emerald-300" aria-hidden="true" />
          </Link>
        ) : (
          <Link href="/assistant" className="glass-card glass-card-hover group flex items-center justify-end gap-3 p-4 text-right">
            <span>
              <span className="block text-[10.5px] font-semibold uppercase tracking-[0.16em] text-slate-500">Academy complete</span>
              <span className="mt-0.5 block text-sm font-medium text-slate-200">Ask an agent what to learn next</span>
            </span>
            <ArrowRight className="h-4 w-4 shrink-0 text-slate-500 transition group-hover:translate-x-0.5 group-hover:text-emerald-300" aria-hidden="true" />
          </Link>
        )}
      </nav>

      {loading && !attempt ? (
        <div className="mt-6 flex items-center gap-2 text-xs text-slate-500">
          <Skeleton className="h-4 w-24" />
        </div>
      ) : null}
    </div>
  );
}

function SectionHeading({ number, title, id }: { number: string; title: string; id: string }) {
  return (
    <div className="flex items-center gap-3">
      <span className="font-mono text-[11px] font-semibold tracking-[0.14em] text-emerald-400/80">{number}</span>
      <h2 id={id} className="font-display text-xl font-semibold tracking-tight text-white sm:text-[22px]">{title}</h2>
      <span className="h-px flex-1 bg-gradient-to-r from-white/[0.09] to-transparent" aria-hidden="true" />
    </div>
  );
}

