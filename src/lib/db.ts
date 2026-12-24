import 'server-only';
import fs from 'node:fs';
import path from 'node:path';
import { SCHEMA_STATEMENTS } from './schema';

type DbClient = {
  query<T extends Record<string, unknown>>(text: string, params?: unknown[]): Promise<{ rows: T[] }>;
};

type DbGlobal = typeof globalThis & {
  __cybermodDb?: Promise<DbClient>;
};

const dbGlobal = globalThis as DbGlobal;

function embeddedDbAllowed(): boolean {
  return process.env.NODE_ENV !== 'production' || process.env.ALLOW_EMBEDDED_DB === 'true';
}

async function createPgClient(): Promise<DbClient> {
  const { Pool } = await import('pg');
  const connectionString = process.env.DATABASE_URL as string;
  const sslDisabled =
    process.env.DATABASE_SSL === 'disable' ||
    /[?&]sslmode=disable/i.test(connectionString) ||
    /^postgres(?:ql)?:\/\/[^@]*@(?:localhost|127\.0\.0\.1)/i.test(connectionString);
  const pool = new Pool({
    connectionString,
    ssl: sslDisabled ? undefined : { rejectUnauthorized: false },
    max: 5,
    idleTimeoutMillis: 30_000,
    connectionTimeoutMillis: 10_000
  });
  pool.on('error', (error) => {
    console.error('[db] idle PostgreSQL client error:', error.message);
  });
  return {
    async query<T extends Record<string, unknown>>(text: string, params: unknown[] = []) {
      const result = await pool.query(text, params);
      return { rows: result.rows as T[] };
    }
  };
}

async function createEmbeddedClient(): Promise<DbClient> {
  if (!embeddedDbAllowed()) {
    throw new Error(
      'DATABASE_URL is not set. Set DATABASE_URL to a managed PostgreSQL connection string in production, or set ALLOW_EMBEDDED_DB=true for a local production test.'
    );
  }
  const { PGlite } = await import('@electric-sql/pglite');
  const dataDir = process.env.EMBEDDED_DB_DIR || path.join(process.cwd(), '.data', 'pgdata');
  fs.mkdirSync(path.dirname(dataDir), { recursive: true });
  const pglite = new PGlite(dataDir);
  await pglite.waitReady;
  return {
    async query<T extends Record<string, unknown>>(text: string, params: unknown[] = []) {
      const result = await pglite.query<T>(text, params);
      return { rows: result.rows };
    }
  };
}

async function createClient(): Promise<DbClient> {
  const hasDatabaseUrl = Boolean(process.env.DATABASE_URL?.trim());
  const client = hasDatabaseUrl ? await createPgClient() : await createEmbeddedClient();
  for (const statement of SCHEMA_STATEMENTS) {
    await client.query(statement);
  }
  return client;
}

/** Returns a ready database client. Safe to call from many requests at once. */
export async function getDb(): Promise<DbClient> {
  if (!dbGlobal.__cybermodDb) {
    dbGlobal.__cybermodDb = createClient().catch((error) => {
      dbGlobal.__cybermodDb = undefined;
      throw error;
    });
  }
  return dbGlobal.__cybermodDb;
}

/** Run a parameterized SQL query. Never pass user input as SQL text. */
export async function query<T extends Record<string, unknown> = Record<string, unknown>>(
  text: string,
  params: unknown[] = []
): Promise<T[]> {
  const db = await getDb();
  const result = await db.query<T>(text, params);
  return result.rows;
}

export async function dbHealth(): Promise<{ ok: boolean; driver: 'postgres' | 'embedded-postgres'; error?: string }> {
  const driver = process.env.DATABASE_URL?.trim() ? 'postgres' : 'embedded-postgres';
  try {
    await query('SELECT 1 AS ok');
    return { ok: true, driver };
  } catch (error) {
    return { ok: false, driver, error: error instanceof Error ? error.message : 'Database error' };
  }
}
