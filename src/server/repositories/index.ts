import 'server-only';
import { getDrizzleDb } from '@/server/db/client';
import { AppError } from '@/server/http/errors';
import { getMemoryStore } from '@/server/repositories/memoryStore';
import { PostgresBackendStore } from '@/server/repositories/postgresStore';
import type { BackendStore } from '@/server/repositories/types';

let pgStoreInstance: PostgresBackendStore | null = null;

/**
 * Returns the active BackendStore:
 * - PostgreSQL + Drizzle when DATABASE_URL is configured
 * - Fails closed (503 database_unavailable) in production if DATABASE_URL is missing
 * - MemoryBackendStore in local development / Vitest when DATABASE_URL is unset
 */
export function getBackendStore(): BackendStore {
  const db = getDrizzleDb();
  if (db) {
    if (!pgStoreInstance) {
      pgStoreInstance = new PostgresBackendStore(db);
    }
    return pgStoreInstance;
  }

  if (process.env.NODE_ENV === 'production') {
    throw new AppError(
      503,
      'database_unavailable',
      'Database is not configured for production.',
    );
  }

  return getMemoryStore();
}
