import type { Prisma, PrismaClient } from './generated/prisma/client';

export type IsolationLevel =
  'ReadCommitted' | 'RepeatableRead' | 'Serializable';

export interface TransactionContext {
  readonly pendingEmailIds?: Set<string>;
  readonly tx: Prisma.TransactionClient;
  readonly correlationId: string;
  readonly isolationLevel: IsolationLevel;
  readonly startedAt: Date;
}

export type DatabaseQueryClient = PrismaClient | Prisma.TransactionClient;
