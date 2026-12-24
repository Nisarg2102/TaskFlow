import { Inject, Injectable } from '@nestjs/common';
import { createHash } from 'node:crypto';
import { Prisma, type TransactionContext } from '@tasky/database';
import { reminderTime, type ReminderCommand } from '@tasky/contracts';
import {
  ForbiddenError,
  ResourceNotFoundError,
  ValidationFailedError,
  VersionConflictError,
} from '../../common/errors';
import type { AuthenticatedActor } from '../../common/policies/authorization-context';
import { DatabaseService } from '../../infrastructure/database/database.service';
import { IdempotencyService } from '../../infrastructure/idempotency/idempotency.service';
import { RateLimitService } from '../../infrastructure/rate-limiting/rate-limit.service';
import { SynchronizationRevisionService } from '../../infrastructure/synchronization/synchronization-revision.service';
import { TransactionCoordinator } from '../../infrastructure/transactions/transaction-coordinator';

function unavailable() {
  return new ResourceNotFoundError(
    'TASK_NOT_FOUND',
    'This task is no longer available for personal reminders.',
  );
}
@Injectable()
export class RemindersService {
  constructor(
    @Inject(DatabaseService) private db: DatabaseService,
    @Inject(TransactionCoordinator)
    private transactions: TransactionCoordinator,
    @Inject(IdempotencyService) private retries: IdempotencyService,
    @Inject(RateLimitService) private rate: RateLimitService,
    @Inject(SynchronizationRevisionService)
    private revisions: SynchronizationRevisionService,
  ) {}
  private async authorize(actor: AuthenticatedActor, write: boolean) {
    if (
      actor.status !== 'ACTIVE' ||
      actor.sessionScope !== 'EMPLOYEE' ||
      !actor.role ||
      actor.role === 'ADMIN'
    )
      throw new ForbiddenError();
    await this.rate.enforce(
      {
        scopeType: 'ACCOUNT',
        operation: write ? 'reminders.write' : 'reminders.read',
        maxRequests: write ? 40 : 300,
        windowSeconds: 60,
      },
      createHash('sha256').update(actor.accountId).digest('hex'),
    );
    return actor.accountId;
  }
  async list(actor: AuthenticatedActor, ids: string[]) {
    const owner = await this.authorize(actor, false);
    return this.read(this.db.getReadClient(), owner, ids);
  }
  private async read(
    db: Pick<TransactionContext['tx'], '$queryRaw'>,
    owner: string,
    ids: string[],
  ) {
    const rows = await db.$queryRaw<
      {
        taskId: string;
        relationshipId: string;
        id: string | null;
        remindAt: Date;
        version: number;
      }[]
    >`
SELECT t.id AS "taskId",r.id AS "relationshipId",p.id,p.remind_at AS "remindAt",p.version
FROM app.tasks t JOIN app.accounts a ON a.id=t.current_assignee_id
JOIN app.assignment_relationships r ON r.task_id=t.id AND r.employee_id=a.id AND r.closed_at IS NULL
LEFT JOIN app.personal_task_reminders p ON p.assignment_relationship_id=r.id AND p.employee_id=a.id AND p.triggered_at IS NULL
WHERE a.id=${owner}::uuid AND a.status='ACTIVE' AND a.role IN ('HEAD','HOD','MEMBER')
AND t.status IN ('ASSIGNED','IN_PROGRESS','REOPENED') AND t.id IN (${Prisma.join(ids.map((id) => Prisma.sql`${id}::uuid`))})`;
    return {
      now: new Date().toISOString(),
      items: rows.map(({ taskId, relationshipId, id, version, remindAt }) => ({
        taskId,
        relationshipId,
        reminder: id ? { id, version, remindAt: remindAt.toISOString() } : null,
      })),
    };
  }
  private async lock(
    { tx }: TransactionContext,
    owner: string,
    b: ReminderCommand,
  ) {
    const accounts = await tx.$queryRaw<
      unknown[]
    >`SELECT id FROM app.accounts WHERE id=${owner}::uuid AND status='ACTIVE' AND role IN ('HEAD','HOD','MEMBER') FOR SHARE`;
    if (!accounts.length) throw new ForbiddenError();
    const tasks = await tx.$queryRaw<
      unknown[]
    >`SELECT id FROM app.tasks WHERE id=${b.taskId}::uuid AND current_assignee_id=${owner}::uuid AND status IN ('ASSIGNED','IN_PROGRESS','REOPENED') FOR UPDATE`;
    if (!tasks.length) throw unavailable();
    const rel = await tx.$queryRaw<
      unknown[]
    >`SELECT id FROM app.assignment_relationships WHERE id=${b.relationshipId}::uuid AND task_id=${b.taskId}::uuid AND employee_id=${owner}::uuid AND closed_at IS NULL FOR SHARE`;
    if (!rel.length) throw unavailable();
  }
  async write(
    actor: AuthenticatedActor,
    idempotencyKey: string,
    b: ReminderCommand,
  ) {
    const owner = await this.authorize(actor, true);
    const operation = !('schedule' in b)
      ? 'cancel'
      : 'reminderId' in b
        ? 'edit'
        : 'create';
    return this.transactions.run(async (ctx) => {
      await this.retries.execute({
        ctx,
        actorIdentityId: owner,
        scopeType: 'ACCOUNT',
        scopeFingerprint: owner,
        operation: 'reminders.' + operation,
        idempotencyKey,
        canonicalPayload: b,
        revalidateAuthorization: () => this.lock(ctx, owner, b),
        execute: async () => {
          await this.lock(ctx, owner, b);
          const changed = await this.apply(ctx, owner, b);
          if (changed)
            await this.revisions.incrementInTransaction(ctx, [
              { accountId: owner, domain: 'TASKS' },
            ]);
          return {
            responseStatus: 200,
            resultType: 'REMINDER',
            resultReference: b.taskId,
            safeResult: { changed },
          };
        },
      });
      return this.read(ctx.tx, owner, [b.taskId]);
    });
  }
  private async apply(
    { tx }: TransactionContext,
    employeeId: string,
    b: ReminderCommand,
  ) {
    const binding = {
      employeeId,
      taskId: b.taskId,
      relationshipId: b.relationshipId,
    };
    const table = tx.personalTaskReminder;
    if ('reminderId' in b) {
      const row = await table.findFirst({
        where: { ...binding, id: b.reminderId },
      });
      if (row?.triggeredAt)
        throw new VersionConflictError(
          'This reminder already fired. Check your notifications.',
        );
      if (!row) {
        if (!('schedule' in b)) return false;
        throw new VersionConflictError('This reminder is no longer pending.');
      }
      if (row.version !== b.version) throw new VersionConflictError();
      if (!('schedule' in b)) {
        await table.delete({ where: { id: row.id } });
        return true;
      }
    } else if (
      await table.findFirst({ where: { ...binding, triggeredAt: null } })
    )
      throw new VersionConflictError(
        'A reminder already exists. Edit it instead.',
      );
    const remindAt = reminderTime(b.schedule, new Date());
    if (!(remindAt.getTime() > Date.now()))
      throw new ValidationFailedError('Choose a future date and time in IST.');
    if ('reminderId' in b)
      await table.update({
        where: { id: b.reminderId },
        data: { remindAt, version: { increment: 1 } },
      });
    else await table.create({ data: { ...binding, remindAt } });
    return true;
  }
}
