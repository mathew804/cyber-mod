import 'server-only';
import crypto from 'node:crypto';
import { query } from './db';
import { clientIp } from './rate-limit';

/**
 * Write an audit record for a security-sensitive action.
 * Never pass passwords, tokens, API keys, or full uploaded content in details.
 */
export async function logAudit(
  userId: string | null,
  action: string,
  details: Record<string, unknown> = {},
  request?: Request
): Promise<void> {
  try {
    await query(
      'INSERT INTO audit_logs (id, user_id, action, details, ip) VALUES ($1, $2, $3, $4::jsonb, $5)',
      [crypto.randomUUID(), userId, action, JSON.stringify(details), request ? clientIp(request) : null]
    );
  } catch (error) {
    // Auditing must never break the main action, but the failure should be visible in logs.
    console.error('[audit] failed to write audit log:', error instanceof Error ? error.message : error);
  }
}
