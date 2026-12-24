import crypto from 'node:crypto';
import { NextResponse } from 'next/server';
import {
  GOOGLE_NEXT_COOKIE,
  GOOGLE_STATE_COOKIE,
  GOOGLE_STATE_MAX_AGE_SECONDS,
  getAppOrigin,
  getGoogleConfig,
  getGoogleRedirectUri,
  isSecureOrigin
} from '@/lib/google';
import { isSafeRedirectPath } from '@/lib/session';
import { clientIp, envLimit, rateLimit } from '@/lib/rate-limit';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const url = new URL(request.url);
  const nextParam = url.searchParams.get('next') ?? '';
  const next = isSafeRedirectPath(nextParam) ? nextParam : '/dashboard';
  const origin = getAppOrigin(request);
  const loginErrorUrl = (code: string) => {
    const target = new URL('/login', origin);
    target.searchParams.set('error', code);
    if (next !== '/dashboard') target.searchParams.set('next', next);
    return target;
  };

  const config = getGoogleConfig();
  if (!config.configured) {
    return NextResponse.redirect(loginErrorUrl('google_not_configured'));
  }

  const limit = rateLimit(`google-start:${clientIp(request)}`, envLimit('RATE_LIMIT_AUTH_PER_15MIN', 20), 15 * 60 * 1000);
  if (!limit.ok) {
    return NextResponse.redirect(loginErrorUrl('google_rate_limited'));
  }

  const state = crypto.randomBytes(32).toString('base64url');
  const authUrl = new URL('https://accounts.google.com/o/oauth2/v2/auth');
  authUrl.searchParams.set('client_id', config.clientId);
  authUrl.searchParams.set('redirect_uri', getGoogleRedirectUri(request));
  authUrl.searchParams.set('response_type', 'code');
  authUrl.searchParams.set('scope', 'openid email profile');
  authUrl.searchParams.set('state', state);
  authUrl.searchParams.set('prompt', 'select_account');
  authUrl.searchParams.set('access_type', 'online');

  const response = NextResponse.redirect(authUrl);
  const cookieOptions = {
    httpOnly: true,
    sameSite: 'lax' as const,
    secure: isSecureOrigin(origin),
    path: '/api/auth/google',
    maxAge: GOOGLE_STATE_MAX_AGE_SECONDS
  };
  response.cookies.set(GOOGLE_STATE_COOKIE, state, cookieOptions);
  response.cookies.set(GOOGLE_NEXT_COOKIE, next, cookieOptions);
  return response;
}
