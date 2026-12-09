import { randomUUID } from 'node:crypto';
import { Inject, Injectable } from '@nestjs/common';
import type {
  AuthenticationMethod,
  PendingEmailChange,
  ProfileResponse,
  SynchronizationDomain,
} from '@tasky/contracts';
import {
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

@Injectable()
export class ProfileService {
  constructor(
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

  async changeOwnPassword(params: {
    readonly actor: AuthenticatedActor;
    readonly currentPassword: string;
    readonly newPassword: string;
  }): Promise<{ readonly changed: true }> {
    const account = await this.database.getReadClient().account.findUnique({
      where: { id: params.actor.accountId },
      include: {
        passwordCredential: { select: { passwordHash: true } },
      },
    });
    if (!account) {
      throw new ResourceNotFoundError('EMPLOYEE_NOT_FOUND');
    }
    if (!account.passwordCredential) {
      throw new PasswordPolicyFailedError(
        'Google-only accounts cannot establish a local password through password change.',
      );
    }

    const currentMatches = await this.passwordPolicy.verifyLoginTimingSafe(
      params.currentPassword,
      account.passwordCredential.passwordHash,
    );
    if (!currentMatches) {
      throw new InvalidCredentialsError('Current password is incorrect.');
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
