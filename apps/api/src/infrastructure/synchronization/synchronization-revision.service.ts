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

    // Preserve the canonical lock order without a database round trip per row.
    // PostgreSQL enum order can differ from the domain sort in LockOrderService.
    await ctx.tx.$executeRaw`
      INSERT INTO app.synchronization_revisions (
        account_id, domain, revision, updated_at
      )
      SELECT (target->>'accountId')::uuid,
             (target->>'domain')::app.synchronization_domain,
             1, ${ctx.startedAt}
      FROM jsonb_array_elements(${JSON.stringify(ordered)}::jsonb)
        WITH ORDINALITY AS targets(target, position_index)
      ORDER BY position_index
      ON CONFLICT (account_id, domain)
      DO UPDATE SET
        revision = app.synchronization_revisions.revision + 1,
        updated_at = EXCLUDED.updated_at
    `;
  }
}
