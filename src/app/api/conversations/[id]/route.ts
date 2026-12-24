import { NextResponse } from 'next/server';
import { apiError, blockCrossSite } from '@/lib/api';
import { logAudit } from '@/lib/audit';
import { getCurrentUser } from '@/lib/auth';
import { query } from '@/lib/db';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

interface ConversationRow extends Record<string, unknown> {
  id: string;
  agent_id: string;
  title: string;
  created_at: string | Date;
  updated_at: string | Date;
}

interface MessageRow extends Record<string, unknown> {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  agent_id: string | null;
  metadata: unknown;
  created_at: string | Date;
  seq: string | number;
}

function toIso(value: string | Date): string {
  return value instanceof Date ? value.toISOString() : new Date(value).toISOString();
}

function parseMetadata(value: unknown): Record<string, unknown> {
  if (value && typeof value === 'object' && !Array.isArray(value)) return value as Record<string, unknown>;
  if (typeof value === 'string') {
    try {
      const parsed = JSON.parse(value);
      return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? (parsed as Record<string, unknown>) : {};
    } catch {
      return {};
    }
  }
  return {};
}

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user) return apiError('You must be signed in.', 401);
  const { id } = await context.params;
  if (!UUID_RE.test(id)) return apiError('Conversation not found.', 404);

  try {
    const convRows = await query<ConversationRow>(
      'SELECT id, agent_id, title, created_at, updated_at FROM conversations WHERE id = $1 AND user_id = $2 LIMIT 1',
      [id, user.id]
    );
    if (convRows.length === 0) return apiError('Conversation not found.', 404);
    const conv = convRows[0];
    const rows = await query<MessageRow>(
      'SELECT id, role, content, agent_id, metadata, created_at, seq FROM messages WHERE conversation_id = $1 ORDER BY seq ASC',
      [id]
    );

    return NextResponse.json({
      conversation: {
        id: conv.id,
        agentId: conv.agent_id,
        title: conv.title,
        createdAt: toIso(conv.created_at),
        updatedAt: toIso(conv.updated_at)
      },
      messages: rows.map((row) => {
        const meta = parseMetadata(row.metadata);
        return {
          id: row.id,
          role: row.role,
          content: row.content,
          agentId: row.agent_id,
          createdAt: toIso(row.created_at),
          metadata: {
            fileName: typeof meta.fileName === 'string' ? meta.fileName : undefined,
            mode: typeof meta.mode === 'string' ? meta.mode : undefined,
            provider: typeof meta.provider === 'string' ? meta.provider : undefined,
            model: typeof meta.model === 'string' ? meta.model : undefined
          }
        };
      })
    });
  } catch (error) {
    console.error('[conversations/[id]] GET failed:', error instanceof Error ? error.message : error);
    return apiError('Could not load this conversation.', 500);
  }
}

export async function DELETE(request: Request, context: { params: Promise<{ id: string }> }) {
  const blocked = blockCrossSite(request);
  if (blocked) return blocked;
  const user = await getCurrentUser();
  if (!user) return apiError('You must be signed in.', 401);
  const { id } = await context.params;
  if (!UUID_RE.test(id)) return apiError('Conversation not found.', 404);

  try {
    const deleted = await query<{ id: string }>('DELETE FROM conversations WHERE id = $1 AND user_id = $2 RETURNING id', [id, user.id]);
    if (deleted.length === 0) return apiError('Conversation not found.', 404);
    await logAudit(user.id, 'conversation_deleted', { conversationId: id }, request);
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error('[conversations/[id]] DELETE failed:', error instanceof Error ? error.message : error);
    return apiError('Could not delete this conversation.', 500);
  }
}
