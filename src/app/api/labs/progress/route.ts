import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getLab } from '@/lib/labs';
import { apiError, blockCrossSite, parseJson } from '@/lib/api';
import { getCurrentUser } from '@/lib/auth';
import { query } from '@/lib/db';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

interface LabRow extends Record<string, unknown> {
  lab_id: string;
  completed_steps: unknown;
  updated_at: string | Date;
}

function toIso(value: string | Date): string {
  return value instanceof Date ? value.toISOString() : new Date(value).toISOString();
}

function parseSteps(value: unknown): string[] {
  if (Array.isArray(value)) return value.filter((item): item is string => typeof item === 'string');
  if (typeof value === 'string') {
    try {
      const parsed = JSON.parse(value);
      return Array.isArray(parsed) ? parsed.filter((item): item is string => typeof item === 'string') : [];
    } catch {
      return [];
    }
  }
  return [];
}

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return apiError('You must be signed in.', 401);
  try {
    const rows = await query<LabRow>('SELECT lab_id, completed_steps, updated_at FROM lab_progress WHERE user_id = $1', [user.id]);
    return NextResponse.json({
      progress: rows.map((row) => ({ labId: row.lab_id, completedSteps: parseSteps(row.completed_steps), updatedAt: toIso(row.updated_at) }))
    });
  } catch (error) {
    console.error('[labs/progress] GET failed:', error instanceof Error ? error.message : error);
    return apiError('Could not load lab progress.', 500);
  }
}

const schema = z.object({
  labId: z.string().min(1).max(80),
  completedSteps: z.array(z.string().min(1).max(80)).max(20)
});

export async function POST(request: Request) {
  const blocked = blockCrossSite(request);
  if (blocked) return blocked;
  const user = await getCurrentUser();
  if (!user) return apiError('You must be signed in.', 401);
  const parsed = await parseJson(request, schema);
  if (!parsed.ok) return parsed.response;
  const lab = getLab(parsed.data.labId);
  if (!lab) return apiError('Lab not found.', 404);
  const validIds = new Set(lab.steps.map((step) => step.id));
  const completedSteps = Array.from(new Set(parsed.data.completedSteps.filter((id) => validIds.has(id))));
  const nowIso = new Date().toISOString();

  try {
    await query(
      'INSERT INTO lab_progress (user_id, lab_id, completed_steps, updated_at) VALUES ($1, $2, $3::jsonb, $4) ON CONFLICT (user_id, lab_id) DO UPDATE SET completed_steps = EXCLUDED.completed_steps, updated_at = EXCLUDED.updated_at',
      [user.id, lab.id, JSON.stringify(completedSteps), nowIso]
    );
    return NextResponse.json({ labId: lab.id, completedSteps, updatedAt: nowIso });
  } catch (error) {
    console.error('[labs/progress] POST failed:', error instanceof Error ? error.message : error);
    return apiError('Could not save lab progress.', 500);
  }
}
