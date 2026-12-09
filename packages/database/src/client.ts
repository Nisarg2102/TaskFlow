import { PrismaPg } from '@prisma/adapter-pg';
import { Pool } from 'pg';
import { PrismaClient } from './generated/prisma/client';

export interface DatabaseConnectionOptions {
  readonly connectionString: string;
  readonly maxConnections?: number;
  readonly idleTimeoutMillis?: number;
  readonly connectionTimeoutMillis?: number;
}

export interface ManagedDatabaseClient {
  readonly prisma: PrismaClient;
  readonly pool: Pool;
  disconnect(): Promise<void>;
  ping(): Promise<boolean>;
}

/**
 * Creates a Prisma 7 client backed by pg.Pool and @prisma/adapter-pg.
 */
export function createManagedDatabaseClient(
  options: DatabaseConnectionOptions,
): ManagedDatabaseClient {
  const pool = new Pool({
    connectionString: options.connectionString,
    max: options.maxConnections ?? 10,
    idleTimeoutMillis: options.idleTimeoutMillis ?? 30_000,
    connectionTimeoutMillis: options.connectionTimeoutMillis ?? 5_000,
  });

  const adapter = new PrismaPg(pool);
  const prisma = new PrismaClient({ adapter });

  return {
    prisma,
    pool,
    async disconnect() {
      await prisma.$disconnect();
      await pool.end();
    },
    async ping() {
      try {
        await prisma.$queryRawUnsafe('SELECT 1');
        return true;
      } catch {
        return false;
      }
    },
  };
}
