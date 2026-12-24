import { randomInt, randomUUID, timingSafeEqual } from 'node:crypto';
import { Inject, Injectable } from '@nestjs/common';
import { SECURITY_LIFETIMES } from '@tasky/config';
import type { NotificationEventType, OtpPurpose } from '@tasky/contracts';
import type { TransactionContext } from '@tasky/database';
import { normalizeEmailAddress } from '@tasky/utils';
import {
  InvalidVerificationProofError,
  OtpAttemptsExhaustedError,
  OtpChallengeInvalidError,
  OtpExpiredError,
  OtpInvalidError,
  OtpResendCooldownError,
} from '../../common/errors';
import { CryptographyService } from '../../infrastructure/cryptography/cryptography.service';
import { EmailOutboxService } from '../../infrastructure/email-outbox/email-outbox.service';
import { SecurityConfigService } from '../../infrastructure/security/security-config.service';
import { TransactionCoordinator } from '../../infrastructure/transactions/transaction-coordinator';
import { OtpRepository } from './otp.repository';

export interface IssueOtpChallengeInput {
  readonly accountIdentityId?: string | null;
  readonly emailChangeRequestId?: string | null;
  readonly operationScopeHash: string;
  readonly purpose: OtpPurpose;
  readonly destinationEmail: string;
  readonly outboxEventType: NotificationEventType;
  readonly recipientName?: string;
  readonly passwordChange?: boolean;
  readonly enforceCooldown?: boolean;
}

@Injectable()
export class OtpService {
  constructor(
    @Inject(OtpRepository) private readonly repository: OtpRepository,
    @Inject(TransactionCoordinator)
    private readonly transactions: TransactionCoordinator,
    @Inject(CryptographyService) private readonly crypto: CryptographyService,
    @Inject(EmailOutboxService)
    private readonly emailOutbox: EmailOutboxService,
    @Inject(SecurityConfigService)
    private readonly security: SecurityConfigService,
  ) {}

  computeOtpDigest(
    purpose: OtpPurpose,
    operationScopeHash: string,
    otpCode: string,
  ): string {
    return this.crypto.hmacSha256Hex(
      this.security.sessionSecret,
      `otp:${purpose}:${operationScopeHash}:${otpCode}`,
      'v1',
    );
  }

  async issueChallengeInTransaction(
    ctx: TransactionContext,
    input: IssueOtpChallengeInput,
  ): Promise<{ readonly challengeId: string; readonly expiresAt: Date }> {
    const normalizedEmail = normalizeEmailAddress(input.destinationEmail);

    if (input.enforceCooldown !== false) {
      const latest = await this.repository.findLatestActiveOrRecent(ctx, {
        purpose: input.purpose,
        operationScopeHash: input.operationScopeHash,
        emailChangeRequestId: input.emailChangeRequestId,
      });
      if (latest && latest.status === 'ACTIVE') {
        const elapsedSec = Math.floor(
          (ctx.startedAt.getTime() - latest.createdAt.getTime()) / 1000,
        );
        if (elapsedSec < SECURITY_LIFETIMES.otpResendCooldownSeconds) {
          throw new OtpResendCooldownError(
            SECURITY_LIFETIMES.otpResendCooldownSeconds - elapsedSec,
          );
        }
      }
    }

    await this.repository.supersedeActiveChallenges(ctx, {
      purpose: input.purpose,
      operationScopeHash: input.operationScopeHash,
      emailChangeRequestId: input.emailChangeRequestId ?? undefined,
    });

    const otpCode = randomInt(0, 1_000_000).toString().padStart(6, '0');
    const otpDigest = this.computeOtpDigest(
      input.purpose,
      input.operationScopeHash,
      otpCode,
    );
    const expiresAt = new Date(
      ctx.startedAt.getTime() + SECURITY_LIFETIMES.otpValiditySeconds * 1000,
    );

    const created = await ctx.tx.otpChallenge.create({
      data: {
        accountIdentityId: input.accountIdentityId ?? null,
        emailChangeRequestId: input.emailChangeRequestId ?? null,
        operationScopeHash: input.operationScopeHash,
        purpose: input.purpose,
        destinationEmail: normalizedEmail,
        otpDigest,
        status: 'ACTIVE',
        failedAttempts: 0,
        createdAt: ctx.startedAt,
        expiresAt,
      },
      select: { id: true, expiresAt: true },
    });

    await this.emailOutbox.enqueueInTransaction(ctx, {
      businessEventId: randomUUID(),
      recipientIdentityId: input.accountIdentityId ?? null,
      otpChallengeId: created.id,
      eventType: input.outboxEventType,
      destinationEmail: normalizedEmail,
      protectedPayloadPlaintext: JSON.stringify({
        otp: otpCode,
        ...(input.passwordChange ? { passwordChange: true } : {}),
        expiresMinutes: Math.round(SECURITY_LIFETIMES.otpValiditySeconds / 60),
        purpose: input.purpose,
        recipientName: input.recipientName ?? null,
      }),
      encryptionKey: this.security.outboxEncryptionKey,
    });

    return { challengeId: created.id, expiresAt: created.expiresAt };
  }

  /**
   * Verifies a split-proof OTP (REGISTRATION or PASSWORD_RECOVERY):
   * persists failed attempts independently if invalid/expired, otherwise atomically consumes OTP
   * and sets the 5-minute proof window.
   */
  async verifySplitOtpChallenge(params: {
    readonly purpose: 'REGISTRATION' | 'PASSWORD_RECOVERY';
    readonly operationScopeHash: string;
    readonly challengeId: string;
    readonly otpCode: string;
  }): Promise<{
    readonly challengeId: string;
    readonly destinationEmail: string;
    readonly accountIdentityId: string | null;
    readonly proofExpiresAt: Date;
  }> {
    const result = await this.transactions.run(async (ctx) => {
      const challenge = await this.repository.lockChallengeById(
        ctx,
        params.challengeId,
      );

      if (
        !challenge ||
        challenge.purpose !== params.purpose ||
        challenge.operationScopeHash !== params.operationScopeHash
      ) {
        return { outcome: 'INVALID_CHALLENGE' as const };
      }

      if (challenge.status === 'ATTEMPTS_EXHAUSTED') {
        return { outcome: 'ATTEMPTS_EXHAUSTED' as const };
      }
      if (challenge.status !== 'ACTIVE') {
        return { outcome: 'INVALID_CHALLENGE' as const };
      }
      if (challenge.expiresAt <= ctx.startedAt) {
        return { outcome: 'EXPIRED' as const, challengeId: challenge.id };
      }

      const expectedDigest = this.computeOtpDigest(
        params.purpose,
        challenge.operationScopeHash,
        params.otpCode,
      );
      if (!this.timingSafeStringMatch(expectedDigest, challenge.otpDigest)) {
        return { outcome: 'MISMATCH' as const, challengeId: challenge.id };
      }

      const proofExpiresAt = new Date(
        ctx.startedAt.getTime() +
          SECURITY_LIFETIMES.verificationProofValiditySeconds * 1000,
      );

      await ctx.tx.otpChallenge.update({
        where: { id: challenge.id },
        data: {
          status: 'CONSUMED',
          consumedAt: ctx.startedAt,
          proofExpiresAt,
        },
      });

      return {
        outcome: 'VERIFIED' as const,
        challengeId: challenge.id,
        destinationEmail: challenge.destinationEmail,
        accountIdentityId: challenge.accountIdentityId,
        proofExpiresAt,
      };
    });

    if (result.outcome === 'VERIFIED') {
      return result;
    }
    if (result.outcome === 'EXPIRED') {
      await this.repository.recordFailureIndependently(
        result.challengeId,
        'EXPIRED',
      );
      throw new OtpExpiredError();
    }
    if (result.outcome === 'MISMATCH') {
      const failureOutcome = await this.repository.recordFailureIndependently(
        result.challengeId,
        'FAILED_ATTEMPT',
      );
      if (failureOutcome === 'EXHAUSTED') {
        throw new OtpAttemptsExhaustedError();
      }
      throw new OtpInvalidError();
    }
    if (result.outcome === 'ATTEMPTS_EXHAUSTED') {
      throw new OtpAttemptsExhaustedError();
    }
    throw new OtpChallengeInvalidError();
  }

  /**
   * Atomically consumes an active split-proof within final registration or password reset.
   */
  async consumeSplitProofInTransaction(
    ctx: TransactionContext,
    params: {
      readonly challengeId: string;
      readonly purpose: 'REGISTRATION' | 'PASSWORD_RECOVERY';
      readonly operationScopeHash: string;
      readonly expectedNormalizedEmail: string;
    },
  ): Promise<void> {
    const rows = await ctx.tx.$queryRaw<Array<{ id: string }>>`
      UPDATE app.otp_challenges
      SET proof_consumed_at = ${ctx.startedAt}
      WHERE id = ${params.challengeId}::uuid
        AND purpose = ${params.purpose}::app.otp_purpose
        AND operation_scope_hash = ${params.operationScopeHash}
        AND destination_email = ${params.expectedNormalizedEmail}
        AND status = 'CONSUMED'::app.otp_status
        AND proof_expires_at IS NOT NULL
        AND proof_expires_at > ${ctx.startedAt}
        AND proof_consumed_at IS NULL
      RETURNING id
    `;
    if (rows.length !== 1) {
      throw new InvalidVerificationProofError();
    }
  }

  /**
   * Verifies active OTP for EMAIL_CHANGE inside caller transaction OR durably records failed attempt outside it.
   */
  async verifyEmailChangeOtpAndConsume(
    ctx: TransactionContext,
    params: {
      readonly emailChangeRequestId: string;
      readonly otpCode: string;
    },
  ): Promise<
    | { readonly verified: true; readonly challengeId: string }
    | {
        readonly verified: false;
        readonly reason:
          'INVALID_CHALLENGE' | 'EXPIRED' | 'MISMATCH' | 'EXHAUSTED';
        readonly challengeId?: string;
      }
  > {
    const challenge = await this.repository.lockLatestActiveChallenge(ctx, {
      purpose: 'EMAIL_CHANGE',
      emailChangeRequestId: params.emailChangeRequestId,
    });

    if (!challenge) {
      return { verified: false, reason: 'INVALID_CHALLENGE' };
    }
    if (challenge.status === 'ATTEMPTS_EXHAUSTED') {
      return { verified: false, reason: 'EXHAUSTED' };
    }
    if (challenge.expiresAt <= ctx.startedAt) {
      return { verified: false, reason: 'EXPIRED', challengeId: challenge.id };
    }

    const expectedDigest = this.computeOtpDigest(
      'EMAIL_CHANGE',
      challenge.operationScopeHash,
      params.otpCode,
    );
    if (!this.timingSafeStringMatch(expectedDigest, challenge.otpDigest)) {
      return { verified: false, reason: 'MISMATCH', challengeId: challenge.id };
    }

    await ctx.tx.otpChallenge.update({
      where: { id: challenge.id },
      data: {
        status: 'CONSUMED',
        consumedAt: ctx.startedAt,
      },
    });

    return { verified: true, challengeId: challenge.id };
  }

  async persistOtpFailureAndThrow(
    reason: 'INVALID_CHALLENGE' | 'EXPIRED' | 'MISMATCH' | 'EXHAUSTED',
    challengeId?: string,
  ): Promise<never> {
    if (reason === 'EXPIRED' && challengeId) {
      await this.repository.recordFailureIndependently(challengeId, 'EXPIRED');
      throw new OtpExpiredError();
    }
    if (reason === 'MISMATCH' && challengeId) {
      const outcome = await this.repository.recordFailureIndependently(
        challengeId,
        'FAILED_ATTEMPT',
      );
      if (outcome === 'EXHAUSTED') {
        throw new OtpAttemptsExhaustedError();
      }
      throw new OtpInvalidError();
    }
    if (reason === 'EXHAUSTED') {
      throw new OtpAttemptsExhaustedError();
    }
    throw new OtpChallengeInvalidError();
  }

  private timingSafeStringMatch(a: string, b: string): boolean {
    if (a.length !== b.length) return false;
    return timingSafeEqual(Buffer.from(a, 'utf8'), Buffer.from(b, 'utf8'));
  }
}
