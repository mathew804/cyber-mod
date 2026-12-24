import { NextResponse } from 'next/server';
import { getPublicAiStatus } from '@/lib/ai/config';
import { apiError } from '@/lib/api';
import { getCurrentUser } from '@/lib/auth';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return apiError('You must be signed in.', 401);
  return NextResponse.json(getPublicAiStatus());
}
