import { OtpService } from '../otp/otp.service';
import { RATE_LIMIT_POLICIES } from '../../infrastructure/rate-limiting/rate-limit-policy.registry';
import { RateLimitService } from '../../infrastructure/rate-limiting/rate-limit.service';
import { randomUUID } from 'node:crypto';
import { Inject, Injectable } from '@nestjs/common';
import type {
  AuthenticationMethod,
  PendingEmailChange,
  ProfileResponse,
  SynchronizationDomain,
} from '@tasky/contracts';
import {
  InvalidVerificationProofError,
  InvalidCredentialsError,
  PasswordPolicyFailedError,
  ResourceNotFoundError,
  VersionConflictError,
} from '../../common/errors';
import type { AuthenticatedActor } from '../../common/policies/authorization-context';
import { CryptographyService } from '../../infrastructure/cryptography/cryptography.service';
import { DatabaseService } from '../../infrastructure/database/database.service';
import { EmailOutboxService } from '../../infrastructure/email-outbox/email-outbox.service';
import { NotificationEventService } from '../../infrastructure/notifications/notification-event.service';
import { RecoveryJournalCoordinator } from '../../infrastructure/recovery-journal/recovery-journal-coordinator';
import { SynchronizationRevisionService } from '../../infrastructure/synchronization/synchronization-revision.service';
import { TransactionCoordinator } from '../../infrastructure/transactions/transaction-coordinator';
import { PasswordPolicyService } from '../auth/password-policy.service';
import { SessionService } from '../auth/session.service';
import { EmailChangeCoordinator } from '../../workflows/email-change.coordinator';

// Only the isolated launcher can select the existing demo credential flow.
export const demoPasswordMode =
  process.env.TASKFLOW_DEMO === '1' &&
  process.env.NODE_ENV === 'development' &&
  process.env.APP_ORIGIN === 'http://127.0.0.1:3010' &&
  new URL(process.env.DATABASE_URL ?? 'http://localhost').pathname ===
    '/tasky_demo';
@Injectable()
export class ProfileService {
  constructor(
    @Inject(OtpService) private readonly otp: OtpService,
    @Inject(RateLimitService) private readonly limits: RateLimitService,
    @Inject(DatabaseService) private readonly database: DatabaseService,
    @Inject(TransactionCoordinator)
    private readonly transactions: TransactionCoordinator,
    @Inject(CryptographyService) private readonly crypto: CryptographyService,
    @Inject(PasswordPolicyService)
    private readonly passwordPolicy: PasswordPolicyService,
    @Inject(SessionService) private readonly sessionService: SessionService,
    @Inject(NotificationEventService)
    private readonly notifications: NotificationEventService,
    @Inject(EmailOutboxService)
    private readonly emailOutbox: EmailOutboxService,
    @Inject(SynchronizationRevisionService)
    private readonly syncRevisions: SynchronizationRevisionService,
    @Inject(EmailChangeCoordinator)
    private readonly emailChange: EmailChangeCoordinator,
    @Inject(RecoveryJournalCoordinator)
    private readonly recoveryJournal: RecoveryJournalCoordinator,
  ) {}

  async getMyProfile(actor: AuthenticatedActor): Promise<ProfileResponse> {
    const account = await this.database.getReadClient().account.findUnique({
      where: { id: actor.accountId },
      include: {
        passwordCredential: { select: { accountId: true } },
        googleIdentity: { select: { id: true } },
      },
    });
    if (!account) {
      throw new ResourceNotFoundError('EMPLOYEE_NOT_FOUND');
    }

    const authenticationMethods: AuthenticationMethod[] = [];
    if (account.passwordCredential) authenticationMethods.push('LOCAL');
    if (account.googleIdentity) authenticationMethods.push('GOOGLE');

    const isAdminOrHead = account.role === 'ADMIN' || account.role === 'HEAD';

    return {
      id: account.id,
      fullName: account.fullName,
      email: account.email,
      role: account.role,
      status: account.status,
      authenticationMethods,
      activatedAt: account.activatedAt
        ? account.activatedAt.toISOString()
        : null,
      version: String(account.version),
      availableActions: {
        editName: isAdminOrHead,
        changeEmail: isAdminOrHead,
        changePassword: Boolean(account.passwordCredential),
      },
    };
  }

  async updateOwnName(params: {
    readonly actor: AuthenticatedActor;
    readonly fullName: string;
    readonly expectedVersion: number;
  }): Promise<ProfileResponse> {
    await this.transactions.run(async (ctx) => {
      const rows = await ctx.tx.$queryRaw<
        Array<{ id: string; full_name: string; version: number }>
      >`
        SELECT id, full_name, version
        FROM app.accounts
        WHERE id = ${params.actor.accountId}::uuid
        FOR UPDATE
      `;
      const row = rows[0];
      if (!row) {
        throw new ResourceNotFoundError('EMPLOYEE_NOT_FOUND');
      }
      if (row.version !== params.expectedVersion) {
        throw new VersionConflictError();
      }
      // API-DES-001 §61: no-change requests do not bump version or revisions.
      if (row.full_name === params.fullName) {
        return;
      }

      await ctx.tx.account.update({
        where: { id: row.id },
        data: {
          fullName: params.fullName,
          updatedAt: ctx.startedAt,
          version: { increment: 1 },
        },
      });

      const domains: SynchronizationDomain[] = ['PROFILE', 'EMPLOYEES'];
      await this.syncRevisions.incrementInTransaction(
        ctx,
        domains.map((domain) => ({ accountId: row.id, domain })),
      );
    });

    return this.getMyProfile(params.actor);
  }

  private async passwordContext(actor: AuthenticatedActor) {
    const account = await this.database.getReadClient().account.findUnique({
      where: { id: actor.accountId },
      include: {
        passwordCredential: {
          select: { passwordChangedAt: true, passwordHash: true },
        },
      },
    });
    if (
      !account?.passwordCredential ||
      account.status !== 'ACTIVE' ||
      account.role !== actor.role
    )
      throw new PasswordPolicyFailedError(
        'Password change is unavailable for this account.',
      );
    const operationScopeHash = this.crypto.sha256Hex(
      JSON.stringify([
        'PROFILE_PASSWORD',
        actor.accountId,
        actor.sessionId,
        account.version,
        account.normalizedEmail,
        account.passwordCredential.passwordChangedAt,
      ]),
    );
    return { account, operationScopeHash };
  }
  async sendPasswordOtp(actor: AuthenticatedActor) {
    const { account, operationScopeHash } = await this.passwordContext(actor);
    if (demoPasswordMode) throw new InvalidVerificationProofError();
    await this.limits.enforce(
      RATE_LIMIT_POLICIES.OTP_SEND_SCOPE,
      'profile-password:' + actor.accountId,
    );
    return this.transactions.run(async (ctx) => {
      await ctx.tx
        .$queryRaw`SELECT id FROM app.accounts WHERE id=${account.id}::uuid FOR UPDATE`;
      const issued = await this.otp.issueChallengeInTransaction(ctx, {
        accountIdentityId: account.id,
        operationScopeHash,
        purpose: 'PASSWORD_RECOVERY',
        destinationEmail: account.normalizedEmail,
        outboxEventType: 'PASSWORD_RECOVERY_OTP',
        recipientName: account.fullName,
        passwordChange: true,
      });
      return {
        challengeId: issued.challengeId,
        expiresAt: issued.expiresAt.toISOString(),
      };
    });
  }
  async verifyPasswordOtp(
    actor: AuthenticatedActor,
    challengeId: string,
    otpCode: string,
  ) {
    const { operationScopeHash } = await this.passwordContext(actor);
    if (demoPasswordMode) throw new InvalidVerificationProofError();
    const verified = await this.otp.verifySplitOtpChallenge({
      purpose: 'PASSWORD_RECOVERY',
      operationScopeHash,
      challengeId,
      otpCode,
    });
    return { proofExpiresAt: verified.proofExpiresAt.toISOString() };
  }
  async changeOwnPassword(
    params: {
      readonly actor: AuthenticatedActor;
    } & import('@tasky/contracts').ChangePasswordRequest,
  ): Promise<{ readonly changed: true }> {
    const { account, operationScopeHash } = await this.passwordContext(
      params.actor,
    );
    if ('currentPassword' in params) {
      if (
        !demoPasswordMode ||
        !account.passwordCredential ||
        !(await this.passwordPolicy.verifyLoginTimingSafe(
          params.currentPassword,
          account.passwordCredential.passwordHash,
        ))
      )
        throw new InvalidCredentialsError();
    } else {
      if (demoPasswordMode) throw new InvalidVerificationProofError();
      const proof = await this.database
        .getReadClient()
        .otpChallenge.findFirst({
          where: {
            id: params.challengeId,
            accountIdentityId: account.id,
            operationScopeHash,
            status: 'CONSUMED',
            proofConsumedAt: null,
            proofExpiresAt: { gt: new Date() },
          },
          select: { id: true },
        });
      if (!proof) throw new InvalidVerificationProofError();
    }
    const validatedNew = await this.passwordPolicy.validateAndScreenNewPassword(
      params.newPassword,
    );
    const newHash = await this.crypto.hashPassword(validatedNew);
    const operationId = randomUUID();
    const requestDigest = this.crypto.sha256Hex(
      JSON.stringify({
        eventType: 'PASSWORD_CHANGED',
        accountId: account.id,
        accountVersion: account.version,
      }),
    );

    await this.recoveryJournal.executeProtectedOperation({
      prepareInput: {
        operationId,
        recordType: 'SECURITY_STATE_CHANGE',
        actorIdentityId: params.actor.accountId,
        requestDigest,
        planRevision: 1,
        planDigest: requestDigest,
        targetIds: [account.id],
        expectedVersions: { [account.id]: account.version },
      },
      executeLocal: () =>
        this.transactions.run(async (ctx) => {
          await ctx.tx
            .$queryRaw`SELECT id FROM app.accounts WHERE id=${account.id}::uuid FOR UPDATE`;
          await ctx.tx
            .$queryRaw`SELECT account_id FROM app.password_credentials WHERE account_id=${account.id}::uuid FOR UPDATE`;
          await ctx.tx
            .$queryRaw`SELECT id FROM app.sessions WHERE account_id=${account.id}::uuid AND revoked_at IS NULL ORDER BY id FOR UPDATE`;
          const live = await ctx.tx.session.findFirst({
            where: {
              id: params.actor.sessionId,
              accountId: account.id,
              revokedAt: null,
              expiresAt: { gt: new Date() },
              scope: 'EMPLOYEE',
              account: {
                status: 'ACTIVE',
                version: account.version,
                normalizedEmail: account.normalizedEmail,
                role: params.actor.role,
                passwordCredential: {
                  passwordChangedAt:
                    account.passwordCredential?.passwordChangedAt,
                },
              },
            },
            select: { id: true },
          });
          if (!live) throw new InvalidVerificationProofError();
          if ('challengeId' in params)
            await this.otp.consumeSplitProofInTransaction(ctx, {
              challengeId: params.challengeId,
              purpose: 'PASSWORD_RECOVERY',
              operationScopeHash,
              expectedNormalizedEmail: account.normalizedEmail,
            });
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

          const businessEventId = randomUUID();
          await this.notifications.emitInTransaction(ctx, {
            recipientAccountId: account.id,
            recipientIdentityId: account.id,
            businessEventId,
            eventType: 'PASSWORD_CHANGED',
            category: 'ACCOUNT_SECURITY',
            title: 'Password Changed',
            summary:
              'Your password has been updated and active sessions have been revoked.',
            destinationType: 'ACCOUNT_SECURITY',
          });

          await this.emailOutbox.enqueueInTransaction(ctx, {
            businessEventId,
            recipientIdentityId: account.id,
            eventType: 'PASSWORD_CHANGED',
            destinationEmail: account.email,
            payload: { recipientName: account.fullName },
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
        }),
    });

    return { changed: true };
  }

  initiateOwnEmailChange(params: {
    readonly actor: AuthenticatedActor;
    readonly newEmail: string;
    readonly expectedVersion: number;
    readonly idempotencyKey?: string;
  }): Promise<PendingEmailChange> {
    return this.emailChange.initiateEmailChange({
      actor: params.actor,
      targetAccountId: params.actor.accountId,
      newEmail: params.newEmail,
      expectedVersion: params.expectedVersion,
      isSelfService: true,
      idempotencyKey: params.idempotencyKey,
    });
  }

  getPendingEmailChange(
    actor: AuthenticatedActor,
  ): Promise<PendingEmailChange | null> {
    return this.emailChange.getPendingForTarget(actor.identityId);
  }

  resendEmailChangeOtp(actor: AuthenticatedActor, changeId: string) {
    return this.emailChange.resendOtp({ actor, changeId });
  }

  verifyEmailChangeOtp(
    actor: AuthenticatedActor,
    changeId: string,
    otp: string,
  ) {
    return this.emailChange.verifyAndCommit({ actor, changeId, otpCode: otp });
  }
}
