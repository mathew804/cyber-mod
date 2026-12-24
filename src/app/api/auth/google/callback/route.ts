import crypto from 'node:crypto';
import { NextResponse, type NextRequest } from 'next/server';
import { createRemoteJWKSet, jwtVerify } from 'jose';
import { logAudit } from '@/lib/audit';
import { setSessionCookie } from '@/lib/auth';
import { query } from '@/lib/db';
import {
  GOOGLE_NEXT_COOKIE,
  GOOGLE_STATE_COOKIE,
  getAppOrigin,
  getGoogleConfig,
  getGoogleRedirectUri,
  isSecureOrigin
} from '@/lib/google';
import { isSafeRedirectPath } from '@/lib/session';
import { clientIp, envLimit, rateLimit } from '@/lib/rate-limit';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const GOOGLE_JWKS = createRemoteJWKSet(new URL('https://www.googleapis.com/oauth2/v3/certs'));

function sameString(a: string, b: string): boolean {
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  return left.length === right.length && crypto.timingSafeEqual(left, right);
}

function clearOAuthCookies(response: NextResponse, origin: string): NextResponse {
  const options = {
    httpOnly: true,
    sameSite: 'lax' as const,
    secure: isSecureOrigin(origin),
    path: '/api/auth/google',
    maxAge: 0
  };
  response.cookies.set(GOOGLE_STATE_COOKIE, '', options);
  response.cookies.set(GOOGLE_NEXT_COOKIE, '', options);
  return response;
}

function redirectToLogin(request: NextRequest, origin: string, code: string, next: string): NextResponse {
  const target = new URL('/login', origin);
  target.searchParams.set('error', code);
  if (next && next !== '/dashboard') target.searchParams.set('next', next);
  return clearOAuthCookies(NextResponse.redirect(target), origin);
}

interface GoogleTokenResponse {
  id_token?: string;
  error?: string;
}

export async function GET(request: NextRequest) {
  const origin = getAppOrigin(request);
  const url = new URL(request.url);
  const storedState = request.cookies.get(GOOGLE_STATE_COOKIE)?.value || '';
  const storedNext = request.cookies.get(GOOGLE_NEXT_COOKIE)?.value || '';
  const next = isSafeRedirectPath(storedNext) ? storedNext : '/dashboard';

  const config = getGoogleConfig();
  if (!config.configured) return redirectToLogin(request, origin, 'google_not_configured', next);

  const limit = rateLimit(`google-callback:${clientIp(request)}`, envLimit('RATE_LIMIT_AUTH_PER_15MIN', 20), 15 * 60 * 1000);
  if (!limit.ok) return redirectToLogin(request, origin, 'google_rate_limited', next);

  if (url.searchParams.get('error')) return redirectToLogin(request, origin, 'google_cancelled', next);

  const state = url.searchParams.get('state') || '';
  const code = url.searchParams.get('code') || '';
  if (!state || !storedState || !sameString(state, storedState)) {
    return redirectToLogin(request, origin, 'google_state', next);
  }
  if (!code) return redirectToLogin(request, origin, 'google_failed', next);

  try {
    const tokenResponse = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        Accept: 'application/json'
      },
      body: new URLSearchParams({
        code,
        client_id: config.clientId,
        client_secret: config.clientSecret,
        redirect_uri: getGoogleRedirectUri(request),
        grant_type: 'authorization_code'
      }),
      cache: 'no-store',
      signal: AbortSignal.timeout(15_000)
    });
    const tokens = (await tokenResponse.json().catch(() => ({}))) as GoogleTokenResponse;
    if (!tokenResponse.ok || !tokens.id_token) {
      console.error('[auth/google] token exchange failed:', tokenResponse.status, tokens.error || 'no id_token');
      return redirectToLogin(request, origin, 'google_failed', next);
    }

    const { payload } = await jwtVerify(tokens.id_token, GOOGLE_JWKS, {
      issuer: ['https://accounts.google.com', 'accounts.google.com'],
      audience: config.clientId
    });
    const sub = typeof payload.sub === 'string' ? payload.sub : '';
    const email = typeof payload.email === 'string' ? payload.email.trim().toLowerCase() : '';
    const emailVerified = payload.email_verified === true || payload.email_verified === 'true';
    const rawName = typeof payload.name === 'string' ? payload.name.trim() : '';
    if (!sub || !email || !emailVerified) {
      console.error('[auth/google] id_token is missing a verified email or subject');
      return redirectToLogin(request, origin, 'google_failed', next);
    }
    const name = (rawName || email.split('@')[0] || 'Cyber Mod user').slice(0, 60);

    let user: { id: string; email: string; name: string } | null = null;
    let created = false;

    const bySub = await query<{ id: string; email: string; name: string }>(
      'SELECT id, email, name FROM users WHERE google_sub = $1 LIMIT 1',
      [sub]
    );
    if (bySub.length > 0) {
      user = bySub[0];
    } else {
      const byEmail = await query<{ id: string; email: string; name: string; google_sub: string | null }>(
        'SELECT id, email, name, google_sub FROM users WHERE lower(email) = lower($1) LIMIT 1',
        [email]
      );
      if (byEmail.length > 0) {
        if (byEmail[0].google_sub && byEmail[0].google_sub !== sub) {
          return redirectToLogin(request, origin, 'google_account_conflict', next);
        }
        await query('UPDATE users SET google_sub = $1 WHERE id = $2', [sub, byEmail[0].id]);
        user = { id: byEmail[0].id, email: byEmail[0].email, name: byEmail[0].name };
      } else {
        const id = crypto.randomUUID();
        await query(
          'INSERT INTO users (id, email, name, password_hash, google_sub) VALUES ($1, $2, $3, NULL, $4)',
          [id, email, name, sub]
        );
        user = { id, email, name };
        created = true;
      }
    }

    await setSessionCookie({ sub: user.id, email: user.email });
    await logAudit(user.id, 'google_login', { created }, request);
    return clearOAuthCookies(NextResponse.redirect(new URL(next, origin)), origin);
  } catch (error) {
    console.error('[auth/google] failed:', error instanceof Error ? error.message : error);
    return redirectToLogin(request, origin, 'google_failed', next);
  }
}
