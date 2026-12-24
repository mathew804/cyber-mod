import crypto from 'node:crypto';
import { NextResponse } from 'next/server';
import { hash } from 'bcryptjs';
import { z } from 'zod';
import { apiError, blockCrossSite, parseJson, rateLimitResponse } from '@/lib/api';
import { logAudit } from '@/lib/audit';
import { setSessionCookie } from '@/lib/auth';
import { query } from '@/lib/db';
import { clientIp, envLimit, rateLimit } from '@/lib/rate-limit';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const registerSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters.').max(60, 'Name is too long.'),
  email: z.string().trim().toLowerCase().email('Enter a valid email address.').max(254),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters.')
    .max(128, 'Password is too long.')
    .regex(/[A-Za-z]/, 'Password must include at least one letter.')
    .regex(/\d/, 'Password must include at least one number.')
});

export async function POST(request: Request) {
  const blocked = blockCrossSite(request);
  if (blocked) return blocked;

  const ip = clientIp(request);
  const limit = rateLimit(`register:${ip}`, envLimit('RATE_LIMIT_AUTH_PER_15MIN', 20), 15 * 60 * 1000);
  if (!limit.ok) return rateLimitResponse(limit.retryAfterSeconds, 'Too many sign-up attempts. Please try again later.');

  const parsed = await parseJson(request, registerSchema);
  if (!parsed.ok) return parsed.response;
  const { name, email, password } = parsed.data;

  try {
    const existing = await query<{ id: string }>('SELECT id FROM users WHERE lower(email) = lower($1) LIMIT 1', [email]);
    if (existing.length > 0) {
      return apiError('An account with this email already exists. Try signing in instead.', 409);
    }

    const id = crypto.randomUUID();
    const passwordHash = await hash(password, 12);
    await query(
      'INSERT INTO users (id, email, name, password_hash) VALUES ($1, $2, $3, $4)',
      [id, email, name, passwordHash]
    );
    await setSessionCookie({ sub: id, email });
    await logAudit(id, 'user_registered', { emailDomain: email.split('@')[1] ?? '' }, request);
    return NextResponse.json({ user: { id, name, email } }, { status: 201 });
  } catch (error) {
    const code = (error as { code?: string })?.code;
    if (code === '23505') {
      return apiError('An account with this email already exists. Try signing in instead.', 409);
    }
    console.error('[auth/register] failed:', error instanceof Error ? error.message : error);
    return apiError('Could not create your account right now. Check the database connection and try again.', 500);
  }
}
