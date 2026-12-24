import { compare } from 'bcryptjs';
import { NextResponse } from 'next/server';
import { z } from 'zod';
import { apiError, blockCrossSite, parseJson, rateLimitResponse } from '@/lib/api';
import { logAudit } from '@/lib/audit';
import { setSessionCookie } from '@/lib/auth';
import { query } from '@/lib/db';
import { clientIp, envLimit, rateLimit } from '@/lib/rate-limit';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email('Enter a valid email address.').max(254),
  password: z.string().min(1, 'Enter your password.').max(128)
});

export async function POST(request: Request) {
  const blocked = blockCrossSite(request);
  if (blocked) return blocked;

  const ip = clientIp(request);
  const limit = rateLimit(`login:${ip}`, envLimit('RATE_LIMIT_AUTH_PER_15MIN', 20), 15 * 60 * 1000);
  if (!limit.ok) return rateLimitResponse(limit.retryAfterSeconds, 'Too many sign-in attempts. Please try again later.');

  const parsed = await parseJson(request, loginSchema);
  if (!parsed.ok) return parsed.response;
  const { email, password } = parsed.data;

  const accountLimit = rateLimit(`login-account:${email}`, 10, 15 * 60 * 1000);
  if (!accountLimit.ok) return rateLimitResponse(accountLimit.retryAfterSeconds, 'Too many sign-in attempts for this account. Please wait and try again.');

  try {
    const rows = await query<{ id: string; email: string; name: string; password_hash: string | null }>(
      'SELECT id, email, name, password_hash FROM users WHERE lower(email) = lower($1) LIMIT 1',
      [email]
    );
    if (rows.length === 0) {
      await logAudit(null, 'login_failed', { reason: 'unknown_account' }, request);
      return apiError('Invalid email or password.', 401);
    }
    const user = rows[0];
    if (!user.password_hash) {
      await logAudit(user.id, 'login_failed', { reason: 'google_only_account' }, request);
      return apiError('This account uses Google sign-in. Choose Continue with Google.', 401);
    }
    const valid = await compare(password, user.password_hash);
    if (!valid) {
      await logAudit(user.id, 'login_failed', { reason: 'bad_password' }, request);
      return apiError('Invalid email or password.', 401);
    }
    await setSessionCookie({ sub: user.id, email: user.email });
    await logAudit(user.id, 'login_succeeded', {}, request);
    return NextResponse.json({ user: { id: user.id, name: user.name, email: user.email } });
  } catch (error) {
    console.error('[auth/login] failed:', error instanceof Error ? error.message : error);
    return apiError('Could not sign you in right now. Check the database connection and try again.', 500);
  }
}
