import crypto from 'node:crypto';
import { NextResponse, type NextRequest } from 'next/server';
import { logAudit } from '@/lib/audit';
import { getCurrentUser, setSessionCookie } from '@/lib/auth';
import { query } from '@/lib/db';
import { getAppOrigin } from '@/lib/google';
import { isSafeRedirectPath } from '@/lib/session';
import { clientIp, envLimit, rateLimit } from '@/lib/rate-limit';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * No-login entry point. A visitor without a session gets a private guest
 * account and a normal session cookie, then lands directly in the app.
 */
export async function GET(request: NextRequest) {
  const url = new URL(request.url);
  const nextParam = url.searchParams.get('next') ?? '';
  const next = isSafeRedirectPath(nextParam) && !nextParam.startsWith('/api/') ? nextParam : '/dashboard';
  const origin = getAppOrigin(request);
  const target = new URL(next, origin);

  const existing = await getCurrentUser();
  if (existing) return NextResponse.redirect(target);

  const limit = rateLimit(`guest-start:${clientIp(request)}`, envLimit('RATE_LIMIT_GUEST_PER_15MIN', 30), 15 * 60 * 1000);
  if (!limit.ok) {
    const fallback = new URL('/login', origin);
    fallback.searchParams.set('error', 'google_rate_limited');
    return NextResponse.redirect(fallback);
  }

  const id = crypto.randomUUID();
  const email = `guest-${id}@guest.cybermod.local`;
  try {
    await query('INSERT INTO users (id, email, name, password_hash, role) VALUES ($1, $2, $3, NULL, $4)', [
      id,
      email,
      'Guest',
      'guest'
    ]);
  } catch (error) {
    console.error('[auth/guest] could not create guest user:', error instanceof Error ? error.message : error);
    const fallback = new URL('/login', origin);
    fallback.searchParams.set('error', 'google_failed');
    return NextResponse.redirect(fallback);
  }

  await setSessionCookie({ sub: id, email });
  await logAudit(id, 'guest_login', {}, request);
  return NextResponse.redirect(target);
}
