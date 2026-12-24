import { NextResponse } from 'next/server';
import { getPublicAiStatus } from '@/lib/ai/config';
import { dbHealth } from '@/lib/db';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET() {
  const db = await dbHealth();
  const ai = getPublicAiStatus();
  return NextResponse.json(
    {
      status: db.ok ? 'ok' : 'degraded',
      database: { ok: db.ok, driver: db.driver },
      ai: { mode: ai.mode, provider: ai.provider },
      time: new Date().toISOString()
    },
    { status: db.ok ? 200 : 503 }
  );
}
