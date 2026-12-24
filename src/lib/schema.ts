/**
 * Database schema for CYBER MOD (PostgreSQL).
 * Applied idempotently at startup through lib/db.ts.
 */
export const SCHEMA_STATEMENTS: string[] = [
  `CREATE TABLE IF NOT EXISTS users (
    id uuid PRIMARY KEY,
    email text NOT NULL UNIQUE,
    name text NOT NULL,
    password_hash text,
    google_sub text,
    role text NOT NULL DEFAULT 'student',
    preferences jsonb NOT NULL DEFAULT '{"daily_goal_lessons":2,"default_agent":"auto"}'::jsonb,
    sessions_valid_after timestamptz NOT NULL DEFAULT now(),
    created_at timestamptz NOT NULL DEFAULT now()
  )`,
  `ALTER TABLE users ADD COLUMN IF NOT EXISTS sessions_valid_after timestamptz NOT NULL DEFAULT now()`,
  `ALTER TABLE users ADD COLUMN IF NOT EXISTS google_sub text`,
  `ALTER TABLE users ALTER COLUMN password_hash DROP NOT NULL`,
  `CREATE UNIQUE INDEX IF NOT EXISTS idx_users_google_sub ON users (google_sub) WHERE google_sub IS NOT NULL`,
  `CREATE TABLE IF NOT EXISTS conversations (
    id uuid PRIMARY KEY,
    user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    agent_id text NOT NULL DEFAULT 'cyber-mentor',
    title text NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now()
  )`,
  `CREATE INDEX IF NOT EXISTS idx_conversations_user_updated ON conversations (user_id, updated_at DESC)`,
  `CREATE TABLE IF NOT EXISTS messages (
    id uuid PRIMARY KEY,
    seq bigserial NOT NULL,
    conversation_id uuid NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
    role text NOT NULL CHECK (role IN ('user', 'assistant')),
    content text NOT NULL,
    agent_id text,
    metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
    created_at timestamptz NOT NULL DEFAULT now()
  )`,
  `ALTER TABLE messages ADD COLUMN IF NOT EXISTS seq bigserial`,
  `CREATE INDEX IF NOT EXISTS idx_messages_conversation_seq ON messages (conversation_id, seq ASC)`,
  `CREATE TABLE IF NOT EXISTS lesson_progress (
    user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    lesson_slug text NOT NULL,
    completed boolean NOT NULL DEFAULT true,
    quiz_score integer NOT NULL DEFAULT 0,
    quiz_total integer NOT NULL DEFAULT 0,
    completed_at timestamptz,
    updated_at timestamptz NOT NULL DEFAULT now(),
    PRIMARY KEY (user_id, lesson_slug)
  )`,
  `CREATE INDEX IF NOT EXISTS idx_lesson_progress_user_updated ON lesson_progress (user_id, updated_at DESC)`,
  `CREATE TABLE IF NOT EXISTS bookmarks (
    user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    lesson_slug text NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now(),
    PRIMARY KEY (user_id, lesson_slug)
  )`,
  `CREATE TABLE IF NOT EXISTS lab_progress (
    user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    lab_id text NOT NULL,
    completed_steps jsonb NOT NULL DEFAULT '[]'::jsonb,
    updated_at timestamptz NOT NULL DEFAULT now(),
    PRIMARY KEY (user_id, lab_id)
  )`,
  `CREATE TABLE IF NOT EXISTS audit_logs (
    id uuid PRIMARY KEY,
    user_id uuid REFERENCES users(id) ON DELETE SET NULL,
    action text NOT NULL,
    details jsonb NOT NULL DEFAULT '{}'::jsonb,
    ip text,
    created_at timestamptz NOT NULL DEFAULT now()
  )`,
  `CREATE INDEX IF NOT EXISTS idx_audit_logs_created ON audit_logs (created_at DESC)`
];
