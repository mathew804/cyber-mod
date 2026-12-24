import { SignJWT, jwtVerify } from 'jose';

export const SESSION_COOKIE = 'cybermod_session';
export const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 7; // 7 days

// Used only when NODE_ENV is not production and AUTH_SECRET is not set.
// Production deployments must set AUTH_SECRET.
const DEV_ONLY_SECRET = 'cyber-mod-local-development-secret-do-not-use-in-production-2026';

export interface SessionPayload {
  sub: string;
  email: string;
  issuedAt: number;
}

export function getAuthSecret(): Uint8Array {
  const secret = process.env.AUTH_SECRET?.trim();
  if (secret && secret.length >= 32) {
    return new TextEncoder().encode(secret);
  }
  if (secret && secret.length > 0 && secret.length < 32) {
    throw new Error('AUTH_SECRET must be at least 32 characters long.');
  }
  if (process.env.NODE_ENV === 'production') {
    throw new Error('AUTH_SECRET is not set. Add a random value of at least 32 characters in production.');
  }
  return new TextEncoder().encode(DEV_ONLY_SECRET);
}

export async function signSessionToken(payload: { sub: string; email: string }): Promise<string> {
  return new SignJWT({ email: payload.email })
    .setProtectedHeader({ alg: 'HS256', typ: 'JWT' })
    .setSubject(payload.sub)
    .setIssuedAt()
    .setExpirationTime(`${SESSION_MAX_AGE_SECONDS}s`)
    .sign(getAuthSecret());
}

export async function verifySessionToken(token: string): Promise<SessionPayload | null> {
  try {
    const { payload } = await jwtVerify(token, getAuthSecret(), { algorithms: ['HS256'] });
    if (typeof payload.sub !== 'string' || typeof payload.email !== 'string' || typeof payload.iat !== 'number') return null;
    return { sub: payload.sub, email: payload.email, issuedAt: payload.iat };
  } catch {
    return null;
  }
}

/** Only allow internal, single-slash paths for post-login redirects. */
export function isSafeRedirectPath(value: unknown): value is string {
  return typeof value === 'string' && value.startsWith('/') && !value.startsWith('//') && !value.includes('\\');
}
