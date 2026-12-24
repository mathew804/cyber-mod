import { NextResponse } from 'next/server';
import { z } from 'zod';
import { AGENT_IDS } from '@/lib/agents';
import { apiError, blockCrossSite, parseJson } from '@/lib/api';
import { logAudit } from '@/lib/audit';
import { getCurrentUser, normalizePreferences } from '@/lib/auth';
import { query } from '@/lib/db';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const schema = z
  .object({
    name: z.string().trim().min(2, 'Name must be at least 2 characters.').max(60, 'Name is too long.').optional(),
    preferences: z
      .object({
        daily_goal_lessons: z.number().int().min(1, 'Goal must be between 1 and 10 lessons.').max(10, 'Goal must be between 1 and 10 lessons.').optional(),
        default_agent: z.enum(['auto', ...AGENT_IDS] as [string, ...string[]]).optional()
      })
      .strict()
      .optional()
  })
  .refine((value) => value.name !== undefined || value.preferences !== undefined, { message: 'Nothing to update.' });

export async function PATCH(request: Request) {
  const blocked = blockCrossSite(request);
  if (blocked) return blocked;
  const user = await getCurrentUser();
  if (!user) return apiError('You must be signed in.', 401);

  const parsed = await parseJson(request, schema);
  if (!parsed.ok) return parsed.response;
  const { name, preferences } = parsed.data;

  try {
    const nextPrefs = normalizePreferences({ ...user.preferences, ...(preferences ?? {}) });
    const nextName = name ?? user.name;
    await query('UPDATE users SET name = $1, preferences = $2::jsonb WHERE id = $3', [nextName, JSON.stringify(nextPrefs), user.id]);
    await logAudit(user.id, 'account_updated', { nameChanged: name !== undefined, preferencesChanged: preferences !== undefined }, request);
    return NextResponse.json({ user: { ...user, name: nextName, preferences: nextPrefs } });
  } catch (error) {
    console.error('[account] update failed:', error instanceof Error ? error.message : error);
    return apiError('Could not update your account right now.', 500);
  }
}
