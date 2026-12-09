import { Inject, Injectable } from '@nestjs/common';
import type { SynchronizationDomain } from '@tasky/contracts';
import type { TransactionContext } from '@tasky/database';
import { LockOrderService } from '../transactions/lock-order.service';

export interface RevisionBumpTarget {
  readonly accountId: string;
  readonly domain: SynchronizationDomain;
}

/**
 * Atomically increments account-scoped synchronization revisions in deterministic key order
 * inside the originating business transaction (PRISMA_SQL_SPECIFICATION §66).
 */
@Injectable()
export class SynchronizationRevisionService {
  constructor(
    @Inject(LockOrderService) private readonly lockOrder: LockOrderService,
  ) {}

  async incrementInTransaction(
    ctx: TransactionContext,
    targets: readonly RevisionBumpTarget[],
  ): Promise<void> {
    if (targets.length === 0) return;

    const deduped = new Map<string, RevisionBumpTarget>();
    for (const target of targets) {
      deduped.set(`${target.accountId}:${target.domain}`, target);
    }

    const ordered = this.lockOrder.sortCompositeKeysAscending(
      Array.from(deduped.values()),
    );

    for (const { accountId, domain } of ordered) {
      await ctx.tx.$executeRaw`
        INSERT INTO app.synchronization_revisions (
          account_id, domain, revision, updated_at
        )
        VALUES (
          ${accountId}::uuid,
          ${domain}::app.synchronization_domain,
          1,
          ${ctx.startedAt}
        )
        ON CONFLICT (account_id, domain)
        DO UPDATE SET
          revision = app.synchronization_revisions.revision + 1,
          updated_at = EXCLUDED.updated_at
      `;
    }
  }
}
