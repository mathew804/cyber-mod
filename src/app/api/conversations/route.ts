import { NextResponse } from 'next/server';
import { apiError } from '@/lib/api';
import { getCurrentUser } from '@/lib/auth';
import { query } from '@/lib/db';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

interface ConversationListRow extends Record<string, unknown> {
  id: string;
  agent_id: string;
  title: string;
  created_at: string | Date;
  updated_at: string | Date;
  last_message: string | null;
  message_count: number | string;
}

function toIso(value: string | Date): string {
  return value instanceof Date ? value.toISOString() : new Date(value).toISOString();
}

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return apiError('You must be signed in.', 401);
  try {
    const rows = await query<ConversationListRow>(
      `SELECT c.id, c.agent_id, c.title, c.created_at, c.updated_at,
              (SELECT m.content FROM messages m WHERE m.conversation_id = c.id ORDER BY m.seq DESC LIMIT 1) AS last_message,
              (SELECT COUNT(*)::int FROM messages m WHERE m.conversation_id = c.id) AS message_count
       FROM conversations c
       WHERE c.user_id = $1
       ORDER BY c.updated_at DESC
       LIMIT 100`,
      [user.id]
    );
    return NextResponse.json({
      conversations: rows.map((row) => ({
        id: row.id,
        agentId: row.agent_id,
        title: row.title,
        createdAt: toIso(row.created_at),
        updatedAt: toIso(row.updated_at),
        preview: (row.last_message ?? '').replace(/\s+/g, ' ').trim().slice(0, 140),
        messageCount: Number(row.message_count) || 0
      }))
    });
  } catch (error) {
    console.error('[conversations] GET failed:', error instanceof Error ? error.message : error);
    return apiError('Could not load your conversations.', 500);
  }
}
