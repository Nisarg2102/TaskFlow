import { Inject, Injectable } from '@nestjs/common';
import type { EmailDeliveryAttemptOutcome } from '@tasky/database';
import { DeliveryDatabase } from './ports';

export interface ClaimedOutboxEvent {
  readonly id: string;
  readonly leaseToken: string;
  readonly leaseExpiresAt: Date;
  readonly attemptCount: number;
}

export interface ReservedAttempt {
  readonly attemptId: string;
  readonly outboxId: string;
  readonly attemptNumber: number;
}

@Injectable()
export class EmailOutboxWorkerRepository {
  constructor(
    @Inject(DeliveryDatabase)
    private readonly database: DeliveryDatabase,
  ) {}

  async claimById(
    id: string,
    owner: string,
  ): Promise<ClaimedOutboxEvent | undefined> {
    const rows = await this.database.getClient().$queryRaw<
      ClaimedOutboxEvent[]
    >`SELECT id, lease_token AS "leaseToken", lease_expires_at AS "leaseExpiresAt",
       attempt_count AS "attemptCount" FROM app.claim_email_outbox_event_by_id(${id}::uuid, ${owner}::text)`;
    return rows[0];
  }

  async eligible(event: ClaimedOutboxEvent, owner: string): Promise<boolean> {
    const rows = await this.database.getClient().$queryRaw<
      Array<{ ok: boolean }>
    >`SELECT app.email_send_eligible(${event.id}::uuid,${owner}::text,${event.leaseToken}::uuid) AS ok`;
    return rows[0]?.ok === true;
  }

  async claimDueEvents(
    batchSize: number,
    workerId: string,
  ): Promise<ClaimedOutboxEvent[]> {
    const rows = await this.database.getClient().$queryRaw<
      Array<{
        id: string;
        lease_token: string;
        lease_expires_at: Date;
        attempt_count: number;
      }>
    >`SELECT id, lease_token, lease_expires_at, attempt_count FROM app.claim_email_outbox_events(${batchSize}::integer, ${workerId}::text)`;

    return rows.map((row) => ({
      id: row.id,
      leaseToken: row.lease_token,
      leaseExpiresAt: row.lease_expires_at,
      attemptCount: row.attempt_count,
    }));
  }

  async renewLease(
    outboxId: string,
    workerId: string,
    leaseToken: string,
  ): Promise<boolean> {
    const rows = await this.database.getClient().$queryRaw<
      Array<{ id: string }>
    >`SELECT id FROM app.renew_email_outbox_lease(${outboxId}::uuid, ${workerId}::text, ${leaseToken}::uuid)`;
    return rows.length === 1;
  }

  async reserveAttempt(
    outboxId: string,
    workerId: string,
    leaseToken: string,
  ): Promise<ReservedAttempt | null> {
    const rows = await this.database.getClient().$queryRaw<
      Array<{ attempt_id: string; outbox_id: string; attempt_number: number }>
    >`SELECT attempt_id, outbox_id, attempt_number FROM app.reserve_email_delivery_attempt(${outboxId}::uuid, ${workerId}::text, ${leaseToken}::uuid)`;
    if (rows.length === 0) return null;
    return {
      attemptId: rows[0].attempt_id,
      outboxId: rows[0].outbox_id,
      attemptNumber: rows[0].attempt_number,
    };
  }

  async finalizeAccepted(
    outboxId: string,
    workerId: string,
    leaseToken: string,
    providerMessageId: string,
    providerStatusCode: number,
    durationMs: number,
  ): Promise<boolean> {
    const rows = await this.database.getClient().$queryRaw<
      Array<{ finalize_email_outbox_accepted: boolean }>
    >`SELECT app.finalize_email_outbox_accepted(${outboxId}::uuid, ${workerId}::text, ${leaseToken}::uuid, ${providerMessageId}::text, ${providerStatusCode}::integer, ${durationMs}::integer)`;
    return rows[0]?.finalize_email_outbox_accepted ?? false;
  }

  async finalizeRetryOrFail(params: {
    readonly outboxId: string;
    readonly workerId: string;
    readonly leaseToken: string;
    readonly attemptOutcome: Extract<
      EmailDeliveryAttemptOutcome,
      'FAILED' | 'OUTCOME_UNKNOWN' | 'CANCELLED'
    >;
    readonly errorCode: string;
    readonly providerStatusCode: number | null;
    readonly durationMs: number;
    readonly nextAttemptAt: Date | null;
    readonly terminalFailure: boolean;
  }): Promise<boolean> {
    const rows = await this.database.getClient().$queryRaw<
      Array<{ finalize_email_outbox_retry_or_fail: boolean }>
    >`
      SELECT app.finalize_email_outbox_retry_or_fail(
        ${params.outboxId}::uuid,
        ${params.workerId}::text,
        ${params.leaseToken}::uuid,
        ${params.attemptOutcome}::app.email_delivery_attempt_outcome,
        ${params.errorCode}::text,
        ${params.providerStatusCode}::integer,
        ${params.durationMs}::integer,
        ${params.nextAttemptAt}::timestamptz(3),
        ${params.terminalFailure}::boolean
      )
    `;
    return rows[0]?.finalize_email_outbox_retry_or_fail ?? false;
  }

  async recoverExpiredLeases(batchSize = 50): Promise<number> {
    const rows = await this.database.getClient().$queryRaw<
      Array<{ recover_expired_email_leases: number }>
    >`SELECT app.recover_expired_email_leases(${batchSize}::integer)`;
    return rows[0]?.recover_expired_email_leases ?? 0;
  }
}
