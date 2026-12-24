import 'server-only';
import { NextResponse } from 'next/server';
import type { ZodType } from 'zod';

export function apiError(message: string, status = 400, extra?: Record<string, unknown>): NextResponse {
  return NextResponse.json({ error: message, ...(extra ?? {}) }, { status });
}

export function apiOk<T>(data: T, status = 200): NextResponse {
  return NextResponse.json(data, { status });
}

/** Reject browser requests that clearly come from another site. */
export function blockCrossSite(request: Request): NextResponse | null {
  const site = request.headers.get('sec-fetch-site');
  if (site === 'cross-site') {
    return apiError('Cross-site requests are not allowed.', 403);
  }
  return null;
}

type ParseResult<T> = { ok: true; data: T } | { ok: false; response: NextResponse };

export async function parseJson<T>(request: Request, schema: ZodType<T>): Promise<ParseResult<T>> {
  let raw: unknown;
  try {
    raw = await request.json();
  } catch {
    return { ok: false, response: apiError('Invalid JSON body.', 400) };
  }
  const parsed = schema.safeParse(raw);
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    const field = issue?.path?.length ? `${issue.path.join('.')}: ` : '';
    return { ok: false, response: apiError(`${field}${issue?.message ?? 'Invalid request.'}`, 422) };
  }
  return { ok: true, data: parsed.data };
}

export function rateLimitResponse(retryAfterSeconds: number, message = 'Too many requests. Please slow down and try again shortly.'): NextResponse {
  const response = apiError(message, 429, { retryAfterSeconds });
  response.headers.set('Retry-After', String(retryAfterSeconds));
  return response;
}

export function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : 'Unexpected server error.';
}
