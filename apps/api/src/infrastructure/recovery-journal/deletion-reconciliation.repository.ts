import { Injectable } from '@nestjs/common';
import type { DeletionType, TransactionContext } from '@tasky/database';

export interface CreateLocalReconciliationInput {
  readonly businessEventId: string;
  readonly deletionType: DeletionType;
  readonly employeeDeletionId?: string | null;
  readonly taskDeletionId?: string | null;
}

@Injectable()
export class DeletionReconciliationRepository {
  async createPendingInTransaction(
    ctx: TransactionContext,
    input: CreateLocalReconciliationInput,
  ): Promise<{ id: string }> {
    return ctx.tx.deletionReconciliationRecord.create({
      data: {
        businessEventId: input.businessEventId,
        deletionType: input.deletionType,
        employeeDeletionId: input.employeeDeletionId ?? null,
        taskDeletionId: input.taskDeletionId ?? null,
        status: 'PENDING',
        createdAt: ctx.startedAt,
        updatedAt: ctx.startedAt,
      },
      select: { id: true },
    });
  }

  async markPersistedInTransaction(
    ctx: TransactionContext,
    businessEventId: string,
    externalReference: string,
  ): Promise<void> {
    await ctx.tx.deletionReconciliationRecord.update({
      where: { businessEventId },
      data: {
        status: 'PERSISTED',
        externalReference,
        externallyPersistedAt: new Date(),
        updatedAt: new Date(),
      },
    });
  }
}
