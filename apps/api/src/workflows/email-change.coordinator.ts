import { randomUUID } from 'node:crypto';
import { Inject, Injectable } from '@nestjs/common';
import { SECURITY_LIFETIMES } from '@tasky/config';
import type {
  PendingEmailChange,
  SynchronizationDomain,
} from '@tasky/contracts';
import { normalizeEmailAddress } from '@tasky/utils';
import {
  EmailChangeExpiredError,
  EmailChangeInvalidatedError,
  EmailUnavailableError,
  ForbiddenError,
  ProtectedAccountError,
  ResourceNotFoundError,
  VersionConflictError,
} from '../common/errors';
import type { AuthenticatedActor } from '../common/policies/authorization-context';
import { CryptographyService } from '../infrastructure/cryptography/cryptography.service';
import { DatabaseService } from '../infrastructure/database/database.service';
import { EmailOutboxService } from '../infrastructure/email-outbox/email-outbox.service';
import { IdempotencyService } from '../infrastructure/idempotency/idempotency.service';
import { NotificationEventService } from '../infrastructure/notifications/notification-event.service';
import { SecurityConfigService } from '../infrastructure/security/security-config.service';
import { SynchronizationRevisionService } from '../infrastructure/synchronization/synchronization-revision.service';
import { LockOrderService } from '../infrastructure/transactions/lock-order.service';
import { TransactionCoordinator } from '../infrastructure/transactions/transaction-coordinator';
import { SessionService } from '../modules/auth/session.service';
import { OtpService } from '../modules/otp/otp.service';

@Injectable()
export class EmailChangeCoordinator {
  constructor(
    @Inject(DatabaseService) private readonly database: DatabaseService,
    @Inject(TransactionCoordinator)
    private readonly transactions: TransactionCoordinator,
    @Inject(LockOrderService) private readonly lockOrder: LockOrderService,
    @Inject(CryptographyService) private readonly crypto: CryptographyService,
    @Inject(SecurityConfigService)
    private readonly security: SecurityConfigService,
    @Inject(OtpService) private readonly otpService: OtpService,
    @Inject(SessionService) private readonly sessionService: SessionService,
    @Inject(IdempotencyService)
    private readonly idempotency: IdempotencyService,
    @Inject(NotificationEventService)
    private readonly notifications: NotificationEventService,
    @Inject(EmailOutboxService)
    private readonly emailOutbox: EmailOutboxService,
    @Inject(SynchronizationRevisionService)
    private readonly syncRevisions: SynchronizationRevisionService,
  ) {}

  async initiateEmailChange(params: {
    readonly actor: AuthenticatedActor;
    readonly targetAccountId: string;
    readonly newEmail: string;
    readonly expectedVersion: number;
    readonly isSelfService: boolean;
    readonly idempotencyKey?: string;
  }): Promise<PendingEmailChange> {
    const normalizedProposed = normalizeEmailAddress(params.newEmail);

    return this.transactions.run(async (ctx) => {
      const executeInitiate = async (): Promise<PendingEmailChange> => {
        const accountIdsToLock = this.lockOrder.sortIdsAscending(
          Array.from(new Set([params.actor.accountId, params.targetAccountId])),
        );

        const lockedAccounts = new Map<
          string,
          {
            id: string;
            fullName: string;
            email: string;
            normalizedEmail: string;
            role: 'ADMIN' | 'HEAD' | 'HOD' | 'MEMBER' | null;
            status: 'PENDING' | 'REJECTED' | 'ACTIVE';
            isSystemAccount: boolean;
            version: number;
          }
        >();

        for (const accountId of accountIdsToLock) {
          const rows = await ctx.tx.$queryRaw<
            Array<{
              id: string;
              fullName: string;
              email: string;
              normalizedEmail: string;
              role: 'ADMIN' | 'HEAD' | 'HOD' | 'MEMBER' | null;
              status: 'PENDING' | 'REJECTED' | 'ACTIVE';
              isSystemAccount: boolean;
              version: number;
            }>
          >`
            SELECT
              id,
              full_name AS "fullName",
              email,
              normalized_email AS "normalizedEmail",
              role,
              status,
              is_system_account AS "isSystemAccount",
              version
            FROM app.accounts
            WHERE id = ${accountId}::uuid
            FOR UPDATE
          `;
          if (rows[0]) {
            lockedAccounts.set(accountId, rows[0]);
          }
        }

        const initiator = lockedAccounts.get(params.actor.accountId);
        if (
          !initiator ||
          initiator.status !== 'ACTIVE' ||
          (initiator.role !== 'ADMIN' && initiator.role !== 'HEAD')
        ) {
          throw new ForbiddenError();
        }

        const target = lockedAccounts.get(params.targetAccountId);
        if (!target) {
          throw new ResourceNotFoundError('EMPLOYEE_NOT_FOUND');
        }
        if (target.status !== 'ACTIVE') {
          throw new ResourceNotFoundError('EMPLOYEE_NOT_FOUND');
        }
        if (!params.isSelfService && target.isSystemAccount) {
          throw new ProtectedAccountError(
            'Protected Admin and Head accounts cannot be modified through employee management.',
          );
        }
        if (target.version !== params.expectedVersion) {
          throw new VersionConflictError();
        }
        if (target.normalizedEmail === normalizedProposed) {
          throw new EmailUnavailableError(
            'New email address must differ from the current email address.',
          );
        }

        const existingCollision = await ctx.tx.account.findUnique({
          where: { normalizedEmail: normalizedProposed },
          select: { id: true },
        });
        if (existingCollision) {
          throw new EmailUnavailableError(
            'This email address is already associated with another account.',
          );
        }

        // Supersede any existing PENDING email change requests + active challenges
        const priorPending = await ctx.tx.emailChangeRequest.findMany({
          where: { targetIdentityId: target.id, status: 'PENDING' },
          select: { id: true },
        });
        if (priorPending.length > 0) {
          await ctx.tx.emailChangeRequest.updateMany({
            where: {
              id: { in: priorPending.map((r) => r.id) },
              status: 'PENDING',
            },
            data: { status: 'SUPERSEDED', invalidatedAt: ctx.startedAt },
          });
          await ctx.tx.otpChallenge.updateMany({
            where: {
              emailChangeRequestId: { in: priorPending.map((r) => r.id) },
              purpose: 'EMAIL_CHANGE',
              status: 'ACTIVE',
            },
            data: { status: 'SUPERSEDED', invalidatedAt: ctx.startedAt },
          });
        }

        const expiresAt = new Date(
          ctx.startedAt.getTime() +
            SECURITY_LIFETIMES.emailChangeRequestValiditySeconds * 1000,
        );

        const changeReq = await ctx.tx.emailChangeRequest.create({
          data: {
            initiatedById: initiator.id,
            targetIdentityId: target.id,
            previousEmail: target.email,
            proposedEmail: normalizedProposed,
            normalizedProposedEmail: normalizedProposed,
            status: 'PENDING',
            createdAt: ctx.startedAt,
            expiresAt,
            reauthenticatedAt: params.actor.reauthenticatedAt ?? ctx.startedAt,
            version: 1,
          },
        });

        const scopeHash = this.crypto.sha256Hex(`EMAIL_CHANGE:${changeReq.id}`);
        await this.otpService.issueChallengeInTransaction(ctx, {
          accountIdentityId: target.id,
          emailChangeRequestId: changeReq.id,
          operationScopeHash: scopeHash,
          purpose: 'EMAIL_CHANGE',
          destinationEmail: normalizedProposed,
          outboxEventType: params.isSelfService
            ? 'SELF_EMAIL_CHANGE_OTP'
            : 'MANAGER_EMAIL_CHANGE_INITIATED',
          recipientName: target.fullName,
          enforceCooldown: false,
        });

        const businessEventId = randomUUID();
        if (!params.isSelfService) {
          await this.notifications.emitInTransaction(ctx, {
            recipientAccountId: target.id,
            recipientIdentityId: target.id,
            businessEventId,
            eventType: 'MANAGER_EMAIL_CHANGE_INITIATED',
            category: 'ACCOUNT_SECURITY',
            title: 'Email Change Initiated',
            summary: `An administrator initiated an email address change for your account. Verify using the code sent to your new email address.`,
            destinationType: 'EMAIL_CHANGE',
            destinationEmailChangeId: changeReq.id,
          });
        }

        const syncTargets: Array<{
          accountId: string;
          domain: SynchronizationDomain;
        }> = [
          { accountId: target.id, domain: 'PROFILE' },
          { accountId: target.id, domain: 'NOTIFICATIONS' },
        ];
        if (!params.isSelfService) {
          syncTargets.push({
            accountId: initiator.id,
            domain: 'EMPLOYEES',
          });
        }
        await this.syncRevisions.incrementInTransaction(ctx, syncTargets);

        return {
          id: changeReq.id,
          proposedEmail: changeReq.proposedEmail,
          status: changeReq.status,
          expiresAt: changeReq.expiresAt.toISOString(),
          canRequestOtp: false,
        };
      };

      if (params.idempotencyKey) {
        const outcome = await this.idempotency.execute({
          ctx,
          actorIdentityId: params.actor.accountId,
          scopeType: 'ACCOUNT',
          scopeFingerprint: params.actor.accountId,
          operation: params.isSelfService
            ? 'profile.emailChange.initiate'
            : `employee.emailChange.initiate.${params.targetAccountId}`,
          idempotencyKey: params.idempotencyKey,
          canonicalPayload: {
            targetAccountId: params.targetAccountId,
            newEmail: normalizedProposed,
            expectedVersion: params.expectedVersion,
          },
          revalidateAuthorization: async () => undefined,
          execute: async () => {
            const pending = await executeInitiate();
            return {
              responseStatus: 201,
              resultReference: pending.id,
              resultType: 'EMAIL_CHANGE',
              safeResult: pending,
            };
          },
        });
        return outcome.data;
      }

      return executeInitiate();
    });
  }

  async getPendingForTarget(
    targetIdentityId: string,
  ): Promise<PendingEmailChange | null> {
    const readClient = this.database.getReadClient();
    const pending = await readClient.emailChangeRequest.findFirst({
      where: {
        targetIdentityId,
        status: 'PENDING',
        expiresAt: { gt: new Date() },
      },
      orderBy: { createdAt: 'desc' },
    });
    if (!pending) {
      return null;
    }

    const latestChallenge = await readClient.otpChallenge.findFirst({
      where: { emailChangeRequestId: pending.id, purpose: 'EMAIL_CHANGE' },
      orderBy: { createdAt: 'desc' },
      select: { createdAt: true, status: true },
    });

    const elapsedSec = latestChallenge
      ? Math.floor((Date.now() - latestChallenge.createdAt.getTime()) / 1000)
      : SECURITY_LIFETIMES.otpResendCooldownSeconds;

    return {
      id: pending.id,
      proposedEmail: pending.proposedEmail,
      status: pending.status,
      expiresAt: pending.expiresAt.toISOString(),
      canRequestOtp:
        !latestChallenge ||
        latestChallenge.status !== 'ACTIVE' ||
        elapsedSec >= SECURITY_LIFETIMES.otpResendCooldownSeconds,
    };
  }

  async resendOtp(params: {
    readonly actor: AuthenticatedActor;
    readonly changeId: string;
  }): Promise<{
    readonly accepted: true;
    readonly expiresInSeconds: number;
    readonly resendCooldownSeconds: number;
  }> {
    return this.transactions.run(async (ctx) => {
      const rows = await ctx.tx.$queryRaw<
        Array<{
          id: string;
          initiatedById: string;
          targetIdentityId: string;
          proposedEmail: string;
          status: string;
          expiresAt: Date;
        }>
      >`
        SELECT
          id,
          initiated_by_id AS "initiatedById",
          target_identity_id AS "targetIdentityId",
          proposed_email AS "proposedEmail",
          status,
          expires_at AS "expiresAt"
        FROM app.email_change_requests
        WHERE id = ${params.changeId}::uuid
        FOR UPDATE
      `;
      const changeReq = rows[0];
      if (!changeReq) {
        throw new ResourceNotFoundError('EMAIL_CHANGE_NOT_FOUND');
      }
      if (changeReq.targetIdentityId !== params.actor.identityId) {
        throw new ForbiddenError(
          'Only the affected employee can request a verification code resend.',
        );
      }
      if (changeReq.status !== 'PENDING') {
        throw new EmailChangeInvalidatedError();
      }
      if (changeReq.expiresAt <= ctx.startedAt) {
        throw new EmailChangeExpiredError();
      }

      const initiator = await ctx.tx.account.findUnique({
        where: { id: changeReq.initiatedById },
        select: { role: true, status: true },
      });
      if (
        !initiator ||
        initiator.status !== 'ACTIVE' ||
        (initiator.role !== 'ADMIN' && initiator.role !== 'HEAD')
      ) {
        throw new EmailChangeInvalidatedError(
          'The initiating manager no longer holds authority for this request.',
        );
      }

      const target = await ctx.tx.account.findUnique({
        where: { id: changeReq.targetIdentityId },
        select: { fullName: true },
      });

      const scopeHash = this.crypto.sha256Hex(`EMAIL_CHANGE:${changeReq.id}`);
      await this.otpService.issueChallengeInTransaction(ctx, {
        accountIdentityId: changeReq.targetIdentityId,
        emailChangeRequestId: changeReq.id,
        operationScopeHash: scopeHash,
        purpose: 'EMAIL_CHANGE',
        destinationEmail: changeReq.proposedEmail,
        outboxEventType:
          changeReq.initiatedById === changeReq.targetIdentityId
            ? 'SELF_EMAIL_CHANGE_OTP'
            : 'MANAGER_EMAIL_CHANGE_INITIATED',
        recipientName: target?.fullName,
        enforceCooldown: true,
      });

      return {
        accepted: true as const,
        expiresInSeconds: SECURITY_LIFETIMES.otpValiditySeconds,
        resendCooldownSeconds: SECURITY_LIFETIMES.otpResendCooldownSeconds,
      };
    });
  }

  async verifyAndCommit(params: {
    readonly actor: AuthenticatedActor;
    readonly changeId: string;
    readonly otpCode: string;
  }): Promise<{ readonly emailChanged: true; readonly email: string }> {
    const outcome = await this.transactions.run(async (ctx) => {
      const reqRows = await ctx.tx.$queryRaw<
        Array<{
          id: string;
          initiatedById: string;
          targetIdentityId: string;
          previousEmail: string;
          proposedEmail: string;
          normalizedProposedEmail: string;
          status: string;
          expiresAt: Date;
        }>
      >`
        SELECT
          id,
          initiated_by_id AS "initiatedById",
          target_identity_id AS "targetIdentityId",
          previous_email AS "previousEmail",
          proposed_email AS "proposedEmail",
          normalized_proposed_email AS "normalizedProposedEmail",
          status,
          expires_at AS "expiresAt"
        FROM app.email_change_requests
        WHERE id = ${params.changeId}::uuid
        FOR UPDATE
      `;
      const changeReq = reqRows[0];
      if (!changeReq) {
        throw new ResourceNotFoundError('EMAIL_CHANGE_NOT_FOUND');
      }
      if (changeReq.targetIdentityId !== params.actor.identityId) {
        throw new ForbiddenError(
          'Only the affected employee can verify this email change.',
        );
      }
      if (changeReq.status !== 'PENDING') {
        throw new EmailChangeInvalidatedError();
      }
      if (changeReq.expiresAt <= ctx.startedAt) {
        await ctx.tx.emailChangeRequest.update({
          where: { id: changeReq.id },
          data: { status: 'EXPIRED' },
        });
        throw new EmailChangeExpiredError();
      }

      // Lock accounts in deterministic ascending order
      const accountIds = this.lockOrder.sortIdsAscending(
        Array.from(
          new Set([changeReq.initiatedById, changeReq.targetIdentityId]),
        ),
      );
      for (const accountId of accountIds) {
        await ctx.tx.$queryRaw`
          SELECT id FROM app.accounts WHERE id = ${accountId}::uuid FOR UPDATE
        `;
      }

      const initiator = await ctx.tx.account.findUnique({
        where: { id: changeReq.initiatedById },
        select: { role: true, status: true },
      });
      if (
        !initiator ||
        initiator.status !== 'ACTIVE' ||
        (initiator.role !== 'ADMIN' && initiator.role !== 'HEAD')
      ) {
        throw new EmailChangeInvalidatedError(
          'The initiating manager no longer holds authority for this request.',
        );
      }

      const target = await ctx.tx.account.findUnique({
        where: { id: changeReq.targetIdentityId },
        select: { id: true, fullName: true, status: true },
      });
      if (!target || target.status !== 'ACTIVE') {
        throw new EmailChangeInvalidatedError();
      }

      const otpCheck = await this.otpService.verifyEmailChangeOtpAndConsume(
        ctx,
        {
          emailChangeRequestId: changeReq.id,
          otpCode: params.otpCode,
        },
      );
      if (!otpCheck.verified) {
        return {
          status: 'OTP_FAILED' as const,
          reason: otpCheck.reason,
          challengeId: otpCheck.challengeId,
        };
      }

      const collision = await ctx.tx.account.findUnique({
        where: { normalizedEmail: changeReq.normalizedProposedEmail },
        select: { id: true },
      });
      if (collision && collision.id !== target.id) {
        throw new EmailUnavailableError();
      }

      await ctx.tx.account.update({
        where: { id: target.id },
        data: {
          email: changeReq.proposedEmail,
          normalizedEmail: changeReq.normalizedProposedEmail,
          emailVerifiedAt: ctx.startedAt,
          updatedAt: ctx.startedAt,
          version: { increment: 1 },
        },
      });

      await ctx.tx.emailChangeRequest.update({
        where: { id: changeReq.id },
        data: {
          status: 'COMPLETED',
          completedAt: ctx.startedAt,
          version: { increment: 1 },
        },
      });

      await this.sessionService.revokeAllAccountSessionsInTransaction(
        ctx,
        target.id,
      );

      const businessEventId = randomUUID();
      await this.notifications.emitInTransaction(ctx, {
        recipientAccountId: target.id,
        recipientIdentityId: target.id,
        businessEventId,
        eventType: 'EMAIL_CHANGE_COMMITTED',
        category: 'ACCOUNT_SECURITY',
        title: 'Email Address Updated',
        summary: `Your account email address has been changed. Sign in with ${changeReq.proposedEmail}.`,
        destinationType: 'EMAIL_CHANGE',
        destinationEmailChangeId: changeReq.id,
      });

      await this.emailOutbox.enqueueInTransaction(ctx, {
        businessEventId,
        recipientIdentityId: target.id,
        eventType: 'PREVIOUS_EMAIL_SECURITY_ALERT',
        destinationEmail: changeReq.previousEmail,
        payload: {
          recipientName: target.fullName,
          newEmail: changeReq.proposedEmail,
        },
      });

      await this.emailOutbox.enqueueInTransaction(ctx, {
        businessEventId,
        recipientIdentityId: target.id,
        eventType: 'NEW_EMAIL_SECURITY_ALERT',
        destinationEmail: changeReq.proposedEmail,
        payload: {
          recipientName: target.fullName,
        },
      });

      const managers = await ctx.tx.account.findMany({
        where: { status: 'ACTIVE', role: { in: ['ADMIN', 'HEAD'] } },
        select: { id: true },
      });
      const syncTargets: Array<{
        accountId: string;
        domain: SynchronizationDomain;
      }> = [
        { accountId: target.id, domain: 'PROFILE' },
        { accountId: target.id, domain: 'AUTHORIZATION' },
        { accountId: target.id, domain: 'NOTIFICATIONS' },
        ...managers.map((m) => ({
          accountId: m.id,
          domain: 'EMPLOYEES' as const,
        })),
      ];
      await this.syncRevisions.incrementInTransaction(ctx, syncTargets);

      return { status: 'COMMITTED' as const, email: changeReq.proposedEmail };
    });

    if (outcome.status === 'OTP_FAILED') {
      return this.otpService.persistOtpFailureAndThrow(
        outcome.reason,
        outcome.challengeId,
      );
    }

    return { emailChanged: true, email: outcome.email };
  }
}
