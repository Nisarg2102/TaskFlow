import { randomUUID } from 'node:crypto';
import { Inject, Injectable } from '@nestjs/common';
import { SECURITY_LIFETIMES } from '@tasky/config';
import type {
  OtpDispatchResponse,
  OtpProofResponse,
  PasswordResetResponse,
  SynchronizationDomain,
} from '@tasky/contracts';
import { normalizeEmailAddress } from '@tasky/utils';
import {
  InvalidVerificationProofError,
  OtpChallengeInvalidError,
} from '../../common/errors';
import { CryptographyService } from '../../infrastructure/cryptography/cryptography.service';
import { DatabaseService } from '../../infrastructure/database/database.service';
import { EmailOutboxService } from '../../infrastructure/email-outbox/email-outbox.service';
import { NotificationEventService } from '../../infrastructure/notifications/notification-event.service';
import { RATE_LIMIT_POLICIES } from '../../infrastructure/rate-limiting/rate-limit-policy.registry';
import { RateLimitService } from '../../infrastructure/rate-limiting/rate-limit.service';
import { RecoveryJournalCoordinator } from '../../infrastructure/recovery-journal/recovery-journal-coordinator';
import { SecurityConfigService } from '../../infrastructure/security/security-config.service';
import { SynchronizationRevisionService } from '../../infrastructure/synchronization/synchronization-revision.service';
import { TransactionCoordinator } from '../../infrastructure/transactions/transaction-coordinator';
import { PasswordPolicyService } from '../auth/password-policy.service';
import { SessionService } from '../auth/session.service';
import { OtpService } from '../otp/otp.service';

interface SealedRecoveryOtpContext extends Record<string, unknown> {
  readonly kind: 'REC_OTP';
  readonly scopeId: string;
  readonly challengeId: string;
  readonly email: string;
}

interface SealedRecoveryProofContext extends Record<string, unknown> {
  readonly kind: 'REC_PROOF';
  readonly scopeId: string;
  readonly challengeId: string;
  readonly email: string;
}

@Injectable()
export class RecoveryService {
  constructor(
    @Inject(DatabaseService) private readonly database: DatabaseService,
    @Inject(TransactionCoordinator)
    private readonly transactions: TransactionCoordinator,
    @Inject(CryptographyService) private readonly crypto: CryptographyService,
    @Inject(SecurityConfigService)
    private readonly security: SecurityConfigService,
    @Inject(RateLimitService) private readonly rateLimit: RateLimitService,
    @Inject(OtpService) private readonly otpService: OtpService,
    @Inject(PasswordPolicyService)
    private readonly passwordPolicy: PasswordPolicyService,
    @Inject(SessionService) private readonly sessionService: SessionService,
    @Inject(NotificationEventService)
    private readonly notifications: NotificationEventService,
    @Inject(EmailOutboxService)
    private readonly emailOutbox: EmailOutboxService,
    @Inject(SynchronizationRevisionService)
    private readonly syncRevisions: SynchronizationRevisionService,
    @Inject(RecoveryJournalCoordinator)
    private readonly recoveryJournal: RecoveryJournalCoordinator,
  ) {}

  async requestRecoveryOtp(params: {
    readonly email: string;
    readonly clientIp: string;
    readonly existingOpCookie?: string;
  }): Promise<{
    readonly response: OtpDispatchResponse;
    readonly sealedOpCookie?: string;
  }> {
    const normalizedEmail = normalizeEmailAddress(params.email);
    const emailDigest = this.crypto.sha256Hex(normalizedEmail);

    await this.rateLimit.enforce(
      RATE_LIMIT_POLICIES.OTP_SEND_SCOPE,
      `rec:${emailDigest}:${params.clientIp}`,
    );

    const existingCtx =
      this.security.unsealOperationContext<SealedRecoveryOtpContext>(
        params.existingOpCookie,
      );
    const scopeId =
      existingCtx &&
      existingCtx.kind === 'REC_OTP' &&
      existingCtx.email === normalizedEmail
        ? existingCtx.scopeId
        : randomUUID();
    const operationScopeHash = this.crypto.sha256Hex(`REC:${scopeId}`);

    const account = await this.database.getReadClient().account.findUnique({
      where: { normalizedEmail },
      include: { passwordCredential: { select: { accountId: true } } },
    });

    // Only eligible local credential accounts trigger real OTP issuance; response stays identical.
    let sealedOpCookie: string | undefined;
    if (account && account.passwordCredential) {
      const issued = await this.transactions.run((ctx) =>
        this.otpService.issueChallengeInTransaction(ctx, {
          accountIdentityId: account.id,
          operationScopeHash,
          purpose: 'PASSWORD_RECOVERY',
          destinationEmail: normalizedEmail,
          outboxEventType: 'PASSWORD_RECOVERY_OTP',
          recipientName: account.fullName,
          enforceCooldown: true,
        }),
      );

      sealedOpCookie =
        this.security.sealOperationContext<SealedRecoveryOtpContext>(
          {
            kind: 'REC_OTP',
            scopeId,
            challengeId: issued.challengeId,
            email: normalizedEmail,
          },
          SECURITY_LIFETIMES.otpValiditySeconds,
        );
    }

    return {
      sealedOpCookie,
      response: {
        accepted: true,
        expiresInSeconds: SECURITY_LIFETIMES.otpValiditySeconds,
        resendCooldownSeconds: SECURITY_LIFETIMES.otpResendCooldownSeconds,
      },
    };
  }

  async verifyRecoveryOtp(params: {
    readonly otp: string;
    readonly sealedOpCookie?: string;
  }): Promise<{
    readonly response: OtpProofResponse;
    readonly sealedProofCookie: string;
  }> {
    const ctx = this.security.unsealOperationContext<SealedRecoveryOtpContext>(
      params.sealedOpCookie,
    );
    if (!ctx || ctx.kind !== 'REC_OTP') {
      throw new OtpChallengeInvalidError();
    }

    const operationScopeHash = this.crypto.sha256Hex(`REC:${ctx.scopeId}`);
    const verified = await this.otpService.verifySplitOtpChallenge({
      purpose: 'PASSWORD_RECOVERY',
      operationScopeHash,
      challengeId: ctx.challengeId,
      otpCode: params.otp,
    });

    const sealedProofCookie =
      this.security.sealOperationContext<SealedRecoveryProofContext>(
        {
          kind: 'REC_PROOF',
          scopeId: ctx.scopeId,
          challengeId: verified.challengeId,
          email: verified.destinationEmail,
        },
        SECURITY_LIFETIMES.verificationProofValiditySeconds,
      );

    return {
      sealedProofCookie,
      response: {
        verified: true,
        proofExpiresAt: verified.proofExpiresAt.toISOString(),
      },
    };
  }

  async resetPassword(params: {
    readonly newPassword: string;
    readonly sealedOpCookie?: string;
  }): Promise<PasswordResetResponse> {
    const proofCtx =
      this.security.unsealOperationContext<SealedRecoveryProofContext>(
        params.sealedOpCookie,
      );
    if (!proofCtx || proofCtx.kind !== 'REC_PROOF') {
      throw new InvalidVerificationProofError();
    }

    const validatedPassword =
      await this.passwordPolicy.validateAndScreenNewPassword(
        params.newPassword,
      );
    const targetAccount = await this.database
      .getReadClient()
      .account.findUnique({
        where: { normalizedEmail: proofCtx.email },
        include: { passwordCredential: { select: { accountId: true } } },
      });
    if (!targetAccount || !targetAccount.passwordCredential) {
      throw new InvalidVerificationProofError();
    }

    const newHash = await this.crypto.hashPassword(validatedPassword);
    const operationScopeHash = this.crypto.sha256Hex(`REC:${proofCtx.scopeId}`);
    const businessEventId = randomUUID();
    const operationId = randomUUID();
    const requestDigest = this.crypto.sha256Hex(
      JSON.stringify({
        eventType: 'PASSWORD_RECOVERED',
        accountId: targetAccount.id,
        accountVersion: targetAccount.version,
        challengeId: proofCtx.challengeId,
      }),
    );

    await this.recoveryJournal.executeProtectedOperation({
      prepareInput: {
        operationId,
        recordType: 'SECURITY_STATE_CHANGE',
        actorIdentityId: targetAccount.id,
        requestDigest,
        planRevision: 1,
        planDigest: requestDigest,
        targetIds: [targetAccount.id],
        expectedVersions: { [targetAccount.id]: targetAccount.version },
      },
      executeLocal: () =>
        this.transactions.run(async (ctx) => {
          await this.otpService.consumeSplitProofInTransaction(ctx, {
            challengeId: proofCtx.challengeId,
            purpose: 'PASSWORD_RECOVERY',
            operationScopeHash,
            expectedNormalizedEmail: proofCtx.email,
          });

          const account = await ctx.tx.account.findUnique({
            where: { normalizedEmail: proofCtx.email },
            include: { passwordCredential: { select: { accountId: true } } },
          });
          if (!account || !account.passwordCredential) {
            throw new InvalidVerificationProofError();
          }

          await ctx.tx.passwordCredential.update({
            where: { accountId: account.id },
            data: {
              passwordHash: newHash,
              passwordChangedAt: ctx.startedAt,
            },
          });

          await this.sessionService.revokeAllAccountSessionsInTransaction(
            ctx,
            account.id,
          );

          // Restricted applicants receive email alert only; active employees also get in-app notification & sync.
          if (account.status === 'ACTIVE') {
            await this.notifications.emitInTransaction(ctx, {
              recipientAccountId: account.id,
              recipientIdentityId: account.id,
              businessEventId,
              eventType: 'PASSWORD_RECOVERED',
              category: 'ACCOUNT_SECURITY',
              title: 'Password Reset Completed',
              summary:
                'Your account password was reset via recovery verification and existing sessions were signed out.',
              destinationType: 'ACCOUNT_SECURITY',
            });

            const domains: SynchronizationDomain[] = [
              'AUTHORIZATION',
              'PROFILE',
              'NOTIFICATIONS',
            ];
            await this.syncRevisions.incrementInTransaction(
              ctx,
              domains.map((domain) => ({ accountId: account.id, domain })),
            );
          }

          await this.emailOutbox.enqueueInTransaction(ctx, {
            businessEventId,
            recipientIdentityId: account.id,
            eventType: 'PASSWORD_RECOVERED',
            destinationEmail: account.email,
            payload: { recipientName: account.fullName },
          });
        }),
    });

    return { reset: true };
  }
}
