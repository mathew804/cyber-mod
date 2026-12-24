import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getLesson } from '@/lib/academy';
import { apiError, blockCrossSite, parseJson } from '@/lib/api';
import { getCurrentUser } from '@/lib/auth';
import { query } from '@/lib/db';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const schema = z.object({ lessonSlug: z.string().min(1).max(120) });

export async function POST(request: Request) {
  const blocked = blockCrossSite(request);
  if (blocked) return blocked;
  const user = await getCurrentUser();
  if (!user) return apiError('You must be signed in.', 401);
  const parsed = await parseJson(request, schema);
  if (!parsed.ok) return parsed.response;
  const { lessonSlug } = parsed.data;
  if (!getLesson(lessonSlug)) return apiError('Lesson not found.', 404);

  try {
    const existing = await query<{ lesson_slug: string }>('SELECT lesson_slug FROM bookmarks WHERE user_id = $1 AND lesson_slug = $2 LIMIT 1', [
      user.id,
      lessonSlug
    ]);
    if (existing.length > 0) {
      await query('DELETE FROM bookmarks WHERE user_id = $1 AND lesson_slug = $2', [user.id, lessonSlug]);
      return NextResponse.json({ lessonSlug, bookmarked: false });
    }
    await query('INSERT INTO bookmarks (user_id, lesson_slug) VALUES ($1, $2)', [user.id, lessonSlug]);
    return NextResponse.json({ lessonSlug, bookmarked: true });
  } catch (error) {
    console.error('[bookmarks] failed:', error instanceof Error ? error.message : error);
    return apiError('Could not update your bookmark.', 500);
  }
}
