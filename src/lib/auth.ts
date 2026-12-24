import 'server-only';
import { cookies } from 'next/headers';
import { query } from './db';
import {
  SESSION_COOKIE,
  SESSION_MAX_AGE_SECONDS,
  signSessionToken,
  verifySessionToken,
  type SessionPayload
} from './session';
import type { AgentSelection } from './agents';
import { isAgentSelection } from './agents';

export interface UserPreferences {
  daily_goal_lessons: number;
  default_agent: AgentSelection;
}

export interface User {
  id: string;
  name: string;
  email: string;
  role: string;
  preferences: UserPreferences;
  created_at: string;
}

interface UserRow extends Record<string, unknown> {
  id: string;
  email: string;
  name: string;
  password_hash: string;
  role: string;
  preferences: unknown;
  sessions_valid_after?: string | Date;
  created_at: string | Date;
}

export const DEFAULT_PREFERENCES: UserPreferences = {
  daily_goal_lessons: 2,
  default_agent: 'auto'
};

export function normalizePreferences(value: unknown): UserPreferences {
  let raw: Record<string, unknown> = {};
  if (typeof value === 'string') {
    try {
      raw = JSON.parse(value) as Record<string, unknown>;
    } catch {
      raw = {};
    }
  } else if (value && typeof value === 'object' && !Array.isArray(value)) {
    raw = value as Record<string, unknown>;
  }
  const goal = Number(raw.daily_goal_lessons);
  const daily_goal_lessons = Number.isFinite(goal) ? Math.min(10, Math.max(1, Math.round(goal))) : DEFAULT_PREFERENCES.daily_goal_lessons;
  const default_agent = isAgentSelection(raw.default_agent) ? raw.default_agent : DEFAULT_PREFERENCES.default_agent;
  return { daily_goal_lessons, default_agent };
}

function toIso(value: string | Date): string {
  return value instanceof Date ? value.toISOString() : new Date(value).toISOString();
}

function mapUser(row: Pick<UserRow, 'id' | 'email' | 'name' | 'role' | 'preferences' | 'created_at'>): User {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    role: row.role,
    preferences: normalizePreferences(row.preferences),
    created_at: toIso(row.created_at)
  };
}

export async function getCurrentUser(): Promise<User | null> {
  try {
    const jar = await cookies();
    const token = jar.get(SESSION_COOKIE)?.value;
    if (!token) return null;
    const payload = await verifySessionToken(token);
    if (!payload) return null;
    const rows = await query<Pick<UserRow, 'id' | 'email' | 'name' | 'role' | 'preferences' | 'created_at' | 'sessions_valid_after'>>(
      'SELECT id, email, name, role, preferences, created_at, sessions_valid_after FROM users WHERE id = $1 LIMIT 1',
      [payload.sub]
    );
    if (rows.length === 0) return null;
    // Tokens issued before a password change are no longer accepted. A short grace
    // window covers the second boundary when a new token is issued right after the update.
    const validAfter = rows[0].sessions_valid_after ? new Date(rows[0].sessions_valid_after).getTime() : 0;
    if (payload.issuedAt * 1000 + 5000 < validAfter) return null;
    return mapUser(rows[0]);
  } catch (error) {
    console.error('[auth] getCurrentUser failed:', error instanceof Error ? error.message : error);
    return null;
  }
}

export async function setSessionCookie(payload: { sub: string; email: string }): Promise<void> {
  const token = await signSessionToken(payload);
  const jar = await cookies();
  jar.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: SESSION_MAX_AGE_SECONDS
  });
}

export async function clearSessionCookie(): Promise<void> {
  const jar = await cookies();
  jar.set(SESSION_COOKIE, '', {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 0
  });
}
