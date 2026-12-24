import { NextResponse } from 'next/server';
import { z } from 'zod';
import { COMPLETION_RATIO, TOTAL_LESSONS, getLesson } from '@/lib/academy';
import { apiError, blockCrossSite, parseJson } from '@/lib/api';
import { logAudit } from '@/lib/audit';
import { getCurrentUser } from '@/lib/auth';
import { query } from '@/lib/db';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

interface ProgressRow extends Record<string, unknown> {
  lesson_slug: string;
  completed: boolean;
  quiz_score: number;
  quiz_total: number;
  completed_at: string | Date | null;
  updated_at: string | Date;
}

function toIso(value: string | Date | null | undefined): string | null {
  if (!value) return null;
  return value instanceof Date ? value.toISOString() : new Date(value).toISOString();
}

const submitSchema = z.object({
  lessonSlug: z.string().min(1).max(120),
  score: z.number().int().min(0).max(20),
  total: z.number().int().min(1).max(20)
});

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return apiError('You must be signed in.', 401);
  try {
    const rows = await query<ProgressRow>(
      'SELECT lesson_slug, completed, quiz_score, quiz_total, completed_at, updated_at FROM lesson_progress WHERE user_id = $1 ORDER BY updated_at DESC',
      [user.id]
    );
    const bookmarks = await query<{ lesson_slug: string }>('SELECT lesson_slug FROM bookmarks WHERE user_id = $1 ORDER BY created_at DESC', [user.id]);
    return NextResponse.json({
      totalLessons: TOTAL_LESSONS,
      attempts: rows.map((row) => ({
        lessonSlug: row.lesson_slug,
        completed: Boolean(row.completed),
        quizScore: Number(row.quiz_score),
        quizTotal: Number(row.quiz_total),
        completedAt: toIso(row.completed_at),
        updatedAt: toIso(row.updated_at)
      })),
      completedSlugs: rows.filter((row) => row.completed).map((row) => row.lesson_slug),
      bookmarkSlugs: bookmarks.map((row) => row.lesson_slug)
    });
  } catch (error) {
    console.error('[progress] GET failed:', error instanceof Error ? error.message : error);
    return apiError('Could not load your learning progress.', 500);
  }
}

export async function POST(request: Request) {
  const blocked = blockCrossSite(request);
  if (blocked) return blocked;
  const user = await getCurrentUser();
  if (!user) return apiError('You must be signed in.', 401);

  const parsed = await parseJson(request, submitSchema);
  if (!parsed.ok) return parsed.response;
  const { lessonSlug, score, total } = parsed.data;
  if (score > total) return apiError('Score cannot be greater than the number of questions.', 422);
  const lesson = getLesson(lessonSlug);
  if (!lesson) return apiError('Lesson not found.', 404);

  try {
    const existingRows = await query<ProgressRow>(
      'SELECT lesson_slug, completed, quiz_score, quiz_total, completed_at, updated_at FROM lesson_progress WHERE user_id = $1 AND lesson_slug = $2 LIMIT 1',
      [user.id, lessonSlug]
    );
    const existing = existingRows[0];
    const ratio = score / total;
    const passedNow = ratio >= COMPLETION_RATIO - 1e-9;
    const wasCompleted = Boolean(existing?.completed);
    const completed = wasCompleted || passedNow;
    const existingRatio = existing && Number(existing.quiz_total) > 0 ? Number(existing.quiz_score) / Number(existing.quiz_total) : -1;
    const keepNewScore = !existing || ratio > existingRatio;
    const bestScore = keepNewScore ? score : Number(existing?.quiz_score ?? 0);
    const bestTotal = keepNewScore ? total : Number(existing?.quiz_total ?? 0);
    const nowIso = new Date().toISOString();
    const completedAt = existing?.completed_at ? toIso(existing.completed_at) : completed ? nowIso : null;

    if (existing) {
      await query(
        'UPDATE lesson_progress SET completed = $1, quiz_score = $2, quiz_total = $3, completed_at = $4, updated_at = $5 WHERE user_id = $6 AND lesson_slug = $7',
        [completed, bestScore, bestTotal, completedAt, nowIso, user.id, lessonSlug]
      );
    } else {
      await query(
        'INSERT INTO lesson_progress (user_id, lesson_slug, completed, quiz_score, quiz_total, completed_at, updated_at) VALUES ($1, $2, $3, $4, $5, $6, $7)',
        [user.id, lessonSlug, completed, bestScore, bestTotal, completedAt, nowIso]
      );
    }

    const newlyCompleted = completed && !wasCompleted;
    if (newlyCompleted) {
      await logAudit(user.id, 'lesson_completed', { lessonSlug, score: bestScore, total: bestTotal }, request);
    }

    return NextResponse.json({
      lessonSlug,
      attempt: { score, total, passed: passedNow },
      completed,
      newlyCompleted,
      quizScore: bestScore,
      quizTotal: bestTotal,
      completedAt
    });
  } catch (error) {
    console.error('[progress] POST failed:', error instanceof Error ? error.message : error);
    return apiError('Could not save your quiz result.', 500);
  }
}
