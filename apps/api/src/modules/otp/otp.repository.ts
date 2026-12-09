import { Inject, Injectable } from '@nestjs/common';
import type { OtpPurpose, OtpStatus } from '@tasky/contracts';
import type { TransactionContext } from '@tasky/database';
import { DatabaseService } from '../../infrastructure/database/database.service';

export interface OtpChallengeRecord {
  readonly id: string;
  readonly accountIdentityId: string | null;
  readonly emailChangeRequestId: string | null;
  readonly operationScopeHash: string;
  readonly purpose: OtpPurpose;
  readonly destinationEmail: string;
  readonly otpDigest: string;
  readonly status: OtpStatus;
  readonly failedAttempts: number;
  readonly createdAt: Date;
  readonly expiresAt: Date;
  readonly consumedAt: Date | null;
  readonly invalidatedAt: Date | null;
  readonly proofExpiresAt: Date | null;
  readonly proofConsumedAt: Date | null;
}

@Injectable()
export class OtpRepository {
  constructor(
    @Inject(DatabaseService) private readonly database: DatabaseService,
  ) {}

  async findLatestActiveOrRecent(
    ctx: TransactionContext,
    params: {
      readonly purpose: OtpPurpose;
      readonly operationScopeHash: string;
      readonly emailChangeRequestId?: string | null;
    },
  ): Promise<OtpChallengeRecord | null> {
    return ctx.tx.otpChallenge.findFirst({
      where: {
        purpose: params.purpose,
        ...(params.emailChangeRequestId
          ? { emailChangeRequestId: params.emailChangeRequestId }
          : { operationScopeHash: params.operationScopeHash }),
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async lockChallengeById(
    ctx: TransactionContext,
    challengeId: string,
  ): Promise<OtpChallengeRecord | null> {
    const rows = await ctx.tx.$queryRaw<OtpChallengeRecord[]>`
      SELECT
        id,
        account_identity_id AS "accountIdentityId",
        email_change_request_id AS "emailChangeRequestId",
        operation_scope_hash AS "operationScopeHash",
        purpose,
        destination_email AS "destinationEmail",
        otp_digest AS "otpDigest",
        status,
        failed_attempts AS "failedAttempts",
        created_at AS "createdAt",
        expires_at AS "expiresAt",
        consumed_at AS "consumedAt",
        invalidated_at AS "invalidatedAt",
        proof_expires_at AS "proofExpiresAt",
        proof_consumed_at AS "proofConsumedAt"
      FROM app.otp_challenges
      WHERE id = ${challengeId}::uuid
      FOR UPDATE
    `;
    return rows[0] ?? null;
  }

  async lockLatestActiveChallenge(
    ctx: TransactionContext,
    params: {
      readonly purpose: OtpPurpose;
      readonly operationScopeHash?: string;
      readonly emailChangeRequestId?: string;
    },
  ): Promise<OtpChallengeRecord | null> {
    const rows = params.emailChangeRequestId
      ? await ctx.tx.$queryRaw<OtpChallengeRecord[]>`
          SELECT
            id,
            account_identity_id AS "accountIdentityId",
            email_change_request_id AS "emailChangeRequestId",
            operation_scope_hash AS "operationScopeHash",
            purpose,
            destination_email AS "destinationEmail",
            otp_digest AS "otpDigest",
            status,
            failed_attempts AS "failedAttempts",
            created_at AS "createdAt",
            expires_at AS "expiresAt",
            consumed_at AS "consumedAt",
            invalidated_at AS "invalidatedAt",
            proof_expires_at AS "proofExpiresAt",
            proof_consumed_at AS "proofConsumedAt"
          FROM app.otp_challenges
          WHERE email_change_request_id = ${params.emailChangeRequestId}::uuid
            AND purpose = 'EMAIL_CHANGE'::app.otp_purpose
            AND status = 'ACTIVE'::app.otp_status
          ORDER BY created_at DESC
          LIMIT 1
          FOR UPDATE
        `
      : await ctx.tx.$queryRaw<OtpChallengeRecord[]>`
          SELECT
            id,
            account_identity_id AS "accountIdentityId",
            email_change_request_id AS "emailChangeRequestId",
            operation_scope_hash AS "operationScopeHash",
            purpose,
            destination_email AS "destinationEmail",
            otp_digest AS "otpDigest",
            status,
            failed_attempts AS "failedAttempts",
            created_at AS "createdAt",
            expires_at AS "expiresAt",
            consumed_at AS "consumedAt",
            invalidated_at AS "invalidatedAt",
            proof_expires_at AS "proofExpiresAt",
            proof_consumed_at AS "proofConsumedAt"
          FROM app.otp_challenges
          WHERE operation_scope_hash = ${params.operationScopeHash ?? ''}
            AND purpose = ${params.purpose}::app.otp_purpose
            AND status = 'ACTIVE'::app.otp_status
          ORDER BY created_at DESC
          LIMIT 1
          FOR UPDATE
        `;
    return rows[0] ?? null;
  }

  async supersedeActiveChallenges(
    ctx: TransactionContext,
    params: {
      readonly purpose: OtpPurpose;
      readonly operationScopeHash?: string;
      readonly emailChangeRequestId?: string;
    },
  ): Promise<void> {
    await ctx.tx.otpChallenge.updateMany({
      where: {
        purpose: params.purpose,
        status: 'ACTIVE',
        ...(params.emailChangeRequestId
          ? { emailChangeRequestId: params.emailChangeRequestId }
          : { operationScopeHash: params.operationScopeHash }),
      },
      data: {
        status: 'SUPERSEDED',
        invalidatedAt: ctx.startedAt,
      },
    });
  }

  /**
   * Durably records a failed OTP attempt or expiry in an independent committed transaction so an
   * error response does not roll back failed_attempts or ATTEMPTS_EXHAUSTED state (SEC-DES-001).
   */
  async recordFailureIndependently(
    challengeId: string,
    mode: 'FAILED_ATTEMPT' | 'EXPIRED',
  ): Promise<'EXHAUSTED' | 'EXPIRED' | 'INVALIDATED' | 'INCREMENTED'> {
    return this.database.getWriteClient().$transaction(async (tx) => {
      const now = new Date();
      const rows = await tx.$queryRaw<
        Array<{ status: OtpStatus; failed_attempts: number }>
      >`
        SELECT status, failed_attempts
        FROM app.otp_challenges
        WHERE id = ${challengeId}::uuid
        FOR UPDATE
      `;
      const row = rows[0];
      if (!row || row.status !== 'ACTIVE') {
        return 'INVALIDATED';
      }
      if (mode === 'EXPIRED') {
        await tx.otpChallenge.update({
          where: { id: challengeId },
          data: { status: 'INVALIDATED', invalidatedAt: now },
        });
        return 'EXPIRED';
      }

      const nextAttempts = row.failed_attempts + 1;
      if (nextAttempts >= 5) {
        await tx.otpChallenge.update({
          where: { id: challengeId },
          data: {
            failedAttempts: 5,
            status: 'ATTEMPTS_EXHAUSTED',
            invalidatedAt: now,
          },
        });
        return 'EXHAUSTED';
      }

      await tx.otpChallenge.update({
        where: { id: challengeId },
        data: { failedAttempts: nextAttempts },
      });
      return 'INCREMENTED';
    });
  }
}
