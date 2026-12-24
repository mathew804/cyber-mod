import { compare, hash } from 'bcryptjs';
import { NextResponse } from 'next/server';
import { z } from 'zod';
import { apiError, blockCrossSite, parseJson, rateLimitResponse } from '@/lib/api';
import { logAudit } from '@/lib/audit';
import { getCurrentUser, setSessionCookie } from '@/lib/auth';
import { query } from '@/lib/db';
import { rateLimit } from '@/lib/rate-limit';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const schema = z.object({
  currentPassword: z.string().min(1, 'Enter your current password.').max(128),
  newPassword: z
    .string()
    .min(8, 'New password must be at least 8 characters.')
    .max(128, 'New password is too long.')
    .regex(/[A-Za-z]/, 'New password must include at least one letter.')
    .regex(/\d/, 'New password must include at least one number.')
});

export async function POST(request: Request) {
  const blocked = blockCrossSite(request);
  if (blocked) return blocked;
  const user = await getCurrentUser();
  if (!user) return apiError('You must be signed in.', 401);

  const limit = rateLimit(`password:${user.id}`, 10, 15 * 60 * 1000);
  if (!limit.ok) return rateLimitResponse(limit.retryAfterSeconds, 'Too many password change attempts. Please wait and try again.');

  const parsed = await parseJson(request, schema);
  if (!parsed.ok) return parsed.response;
  const { currentPassword, newPassword } = parsed.data;

  try {
    const rows = await query<{ password_hash: string | null }>('SELECT password_hash FROM users WHERE id = $1 LIMIT 1', [user.id]);
    if (rows.length === 0) return apiError('Account not found.', 404);
    if (!rows[0].password_hash) {
      return apiError('This account uses Google sign-in. Password change is not available.', 400);
    }
    const valid = await compare(currentPassword, rows[0].password_hash);
    if (!valid) return apiError('Your current password is incorrect.', 400);
    if (currentPassword === newPassword) return apiError('Choose a new password that is different from the current one.', 422);

    const newHash = await hash(newPassword, 12);
    // Invalidate tokens issued before this moment, then issue a fresh cookie for this session.
    await query('UPDATE users SET password_hash = $1, sessions_valid_after = now() WHERE id = $2', [newHash, user.id]);
    await setSessionCookie({ sub: user.id, email: user.email });
    await logAudit(user.id, 'password_changed', {}, request);
    return NextResponse.json({ ok: true, message: 'Password changed. Other sessions have been signed out.' });
  } catch (error) {
    console.error('[account/password] failed:', error instanceof Error ? error.message : error);
    return apiError('Could not change your password right now.', 500);
  }
}
