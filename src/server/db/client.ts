import 'server-only';
import { drizzle, type NodePgDatabase } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import * as schema from '@/server/db/schema';

export type Cert608Db = NodePgDatabase<typeof schema>;

let poolInstance: Pool | null = null;
let dbInstance: Cert608Db | null = null;

export function isDatabaseConfigured(): boolean {
  return Boolean(process.env.DATABASE_URL?.trim());
}

/**
 * Lazily creates the PostgreSQL connection pool only when DATABASE_URL is configured.
 * Zero-env-var `next build` never touches pg.Pool.
 */
export function getPgPool(): Pool | null {
  const url = process.env.DATABASE_URL?.trim();
  if (!url) return null;

  if (!poolInstance) {
    poolInstance = new Pool({
      connectionString: url,
      max: 10,
      idleTimeoutMillis: 30_000,
      connectionTimeoutMillis: 10_000,
    });
  }
  return poolInstance;
}

export function getDrizzleDb(): Cert608Db | null {
  const pool = getPgPool();
  if (!pool) return null;

  if (!dbInstance) {
    dbInstance = drizzle(pool, { schema });
  }
  return dbInstance;
}
