import { NextResponse, type NextRequest } from 'next/server';
import { SESSION_COOKIE, verifySessionToken } from '@/lib/session';

const PROTECTED_PREFIXES = [
  '/dashboard',
  '/assistant',
  '/agents',
  '/academy',
  '/tools',
  '/automation',
  '/terminal',
  '/labs',
  '/profile',
  '/settings'
];

export async function middleware(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const token = request.cookies.get(SESSION_COOKIE)?.value;
  const session = token ? await verifySessionToken(token) : null;

  const isProtected = PROTECTED_PREFIXES.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`));
  if (isProtected && !session) {
    // No login wall: create a private guest session and return to the page.
    const guestUrl = new URL('/api/auth/guest', request.url);
    guestUrl.searchParams.set('next', `${pathname}${search}`);
    const response = NextResponse.redirect(guestUrl);
    if (token) response.cookies.delete(SESSION_COOKIE);
    return response;
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    '/dashboard/:path*',
    '/assistant/:path*',
    '/agents/:path*',
    '/academy/:path*',
    '/tools/:path*',
    '/automation/:path*',
    '/terminal/:path*',
    '/labs/:path*',
    '/profile/:path*',
    '/settings/:path*'
  ]
};
