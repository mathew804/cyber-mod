import { NextResponse } from 'next/server';
import { blockCrossSite } from '@/lib/api';
import { logAudit } from '@/lib/audit';
import { clearSessionCookie, getCurrentUser } from '@/lib/auth';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  const blocked = blockCrossSite(request);
  if (blocked) return blocked;
  const user = await getCurrentUser();
  if (user) await logAudit(user.id, 'logout', {}, request);
  await clearSessionCookie();
  return NextResponse.json({ ok: true });
}
