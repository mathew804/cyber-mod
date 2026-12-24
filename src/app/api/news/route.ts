import { NextResponse } from 'next/server';
import { apiError } from '@/lib/api';
import { getCurrentUser } from '@/lib/auth';
import { getSecurityNews } from '@/lib/news';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return apiError('You must be signed in.', 401);
  try {
    const news = await getSecurityNews();
    return NextResponse.json(news);
  } catch (error) {
    console.error('[news] failed:', error instanceof Error ? error.message : error);
    return apiError('Could not load security news right now.', 500);
  }
}
