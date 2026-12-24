import 'server-only';

export const GOOGLE_STATE_COOKIE = 'cybermod_google_state';
export const GOOGLE_NEXT_COOKIE = 'cybermod_google_next';
export const GOOGLE_STATE_MAX_AGE_SECONDS = 10 * 60;

export interface GoogleConfig {
  clientId: string;
  clientSecret: string;
  configured: boolean;
}

export function getGoogleConfig(): GoogleConfig {
  const clientId = process.env.GOOGLE_CLIENT_ID?.trim() || '';
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET?.trim() || '';
  return { clientId, clientSecret, configured: Boolean(clientId && clientSecret) };
}

/** Public origin used to build OAuth redirects. Set APP_ORIGIN in production. */
export function getAppOrigin(request: Request): string {
  const explicit = process.env.APP_ORIGIN?.trim() || process.env.NEXT_PUBLIC_APP_URL?.trim();
  if (explicit) {
    try {
      return new URL(explicit).origin;
    } catch {
      // Ignore a malformed APP_ORIGIN and fall back to the request origin.
    }
  }
  // Fall back to the public Host headers. In production, set APP_ORIGIN so this
  // value does not depend on the incoming request.
  const headers = request.headers;
  const forwardedHost = headers.get('x-forwarded-host')?.split(',')[0]?.trim();
  const host = forwardedHost || headers.get('host')?.trim() || '';
  if (host && /^[a-z0-9.\-:[\]]+$/i.test(host)) {
    const forwardedProto = headers.get('x-forwarded-proto')?.split(',')[0]?.trim().toLowerCase();
    const proto = forwardedProto === 'https' || forwardedProto === 'http' ? forwardedProto : 'http';
    return `${proto}://${host}`;
  }
  try {
    return new URL(request.url).origin;
  } catch {
    return 'http://localhost:3000';
  }
}

export function getGoogleRedirectUri(request: Request): string {
  const explicit = process.env.GOOGLE_REDIRECT_URI?.trim();
  if (explicit) return explicit;
  return `${getAppOrigin(request)}/api/auth/google/callback`;
}

export function isSecureOrigin(origin: string): boolean {
  return process.env.NODE_ENV === 'production' || origin.startsWith('https://');
}
