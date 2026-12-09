import { randomUUID } from 'node:crypto';
import { Inject, Injectable } from '@nestjs/common';
import { SECURITY_LIFETIMES } from '@tasky/config';
import type {
  ApplicantRegistrationStatus,
  ApproveRegistrationRequest,
  GoogleRegistrationCompleteRequest,
  LocalRegistrationRequest,
  OtpDispatchResponse,
  OtpProofResponse,
  RegistrationCreateResponse,
  RegistrationDetail,
  RegistrationHistoryResponse,
  RegistrationListQuery,
  RegistrationListResponse,
  RegistrationReapplyRequest,
  RegistrationRequestItem,
  RejectRegistrationRequest,
  RequestedEmployeeRole,
  SynchronizationDomain,
} from '@tasky/contracts';
import {
  calculateOffsetPaginationMeta,
  normalizeEmailAddress,
} from '@tasky/utils';
import {
  EmailUnavailableError,
  EmailVerificationRequiredError,
  InvalidVerificationProofError,
  OtpChallengeInvalidError,
  ResourceNotFoundError,
} from '../../common/errors';
import type { AuthenticatedActor } from '../../common/policies/authorization-context';
import { CryptographyService } from '../../infrastructure/cryptography/cryptography.service';
import { DatabaseService } from '../../infrastructure/database/database.service';
import { EmailOutboxService } from '../../infrastructure/email-outbox/email-outbox.service';
import { IdempotencyService } from '../../infrastructure/idempotency/idempotency.service';
import { NotificationEventService } from '../../infrastructure/notifications/notification-event.service';
import { RATE_LIMIT_POLICIES } from '../../infrastructure/rate-limiting/rate-limit-policy.registry';
import { RateLimitService } from '../../infrastructure/rate-limiting/rate-limit.service';
import { SecurityConfigService } from '../../infrastructure/security/security-config.service';
import { SynchronizationRevisionService } from '../../infrastructure/synchronization/synchronization-revision.service';
import { TransactionCoordinator } from '../../infrastructure/transactions/transaction-coordinator';
import type { SealedGoogleRegistrationContext } from '../auth/auth.service';
import { PasswordPolicyService } from '../auth/password-policy.service';
import { SessionService, type IssuedSession } from '../auth/session.service';
import { OtpService } from '../otp/otp.service';
import { RegistrationPolicy } from './registration.policy';
import { RegistrationRepository } from './registration.repository';

interface SealedRegOtpContext extends Record<string, unknown> {
  readonly kind: 'REG_OTP';
  readonly scopeId: string;
  readonly challengeId: string;
  readonly email: string;
}

interface SealedRegProofContext extends Record<string, unknown> {
  readonly kind: 'REG_PROOF';
  readonly scopeId: string;
  readonly challengeId: string;
  readonly email: string;
}

const ALL_EMPLOYEE_DOMAINS: readonly SynchronizationDomain[] = [
  'TASKS',
  'WORKLOAD',
  'COMPLETIONS',
  'EMPLOYEES',
  'REGISTRATIONS',
  'PRIVATE_QUERIES',
  'AUTHORIZATION',
  'PROFILE',
  'NOTIFICATIONS',
];

@Injectable()
export class RegistrationService {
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
    @Inject(IdempotencyService)
    private readonly idempotency: IdempotencyService,
    @Inject(NotificationEventService)
    private readonly notifications: NotificationEventService,
    @Inject(EmailOutboxService)
    private readonly emailOutbox: EmailOutboxService,
    @Inject(SynchronizationRevisionService)
    private readonly syncRevisions: SynchronizationRevisionService,
    @Inject(RegistrationPolicy) private readonly policy: RegistrationPolicy,
    @Inject(RegistrationRepository)
    private readonly repository: RegistrationRepository,
  ) {}

  async requestOtp(params: {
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
      `reg:${emailDigest}:${params.clientIp}`,
    );

    const existingAccount = await this.database
      .getReadClient()
      .account.findUnique({
        where: { normalizedEmail },
        select: { id: true },
      });

    // Do not disclose whether email is already registered; issue OTP only for unclaimed addresses.
    let sealedOpCookie: string | undefined;
    if (!existingAccount) {
      const existingCtx =
        this.security.unsealOperationContext<SealedRegOtpContext>(
          params.existingOpCookie,
        );
      const scopeId =
        existingCtx &&
        existingCtx.kind === 'REG_OTP' &&
        existingCtx.email === normalizedEmail
          ? existingCtx.scopeId
          : randomUUID();
      const operationScopeHash = this.crypto.sha256Hex(`REG:${scopeId}`);

      const issued = await this.transactions.run((ctx) =>
        this.otpService.issueChallengeInTransaction(ctx, {
          accountIdentityId: null,
          operationScopeHash,
          purpose: 'REGISTRATION',
          destinationEmail: normalizedEmail,
          outboxEventType: 'REGISTRATION_OTP',
          enforceCooldown: true,
        }),
      );

      sealedOpCookie = this.security.sealOperationContext<SealedRegOtpContext>(
        {
          kind: 'REG_OTP',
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

  async verifyOtp(params: {
    readonly otp: string;
    readonly sealedOpCookie?: string;
  }): Promise<{
    readonly response: OtpProofResponse;
    readonly sealedProofCookie: string;
  }> {
    const ctx = this.security.unsealOperationContext<SealedRegOtpContext>(
      params.sealedOpCookie,
    );
    if (!ctx || ctx.kind !== 'REG_OTP') {
      throw new OtpChallengeInvalidError();
    }

    const operationScopeHash = this.crypto.sha256Hex(`REG:${ctx.scopeId}`);
    const verified = await this.otpService.verifySplitOtpChallenge({
      purpose: 'REGISTRATION',
      operationScopeHash,
      challengeId: ctx.challengeId,
      otpCode: params.otp,
    });

    const sealedProofCookie =
      this.security.sealOperationContext<SealedRegProofContext>(
        {
          kind: 'REG_PROOF',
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

  async registerLocal(params: {
    readonly input: LocalRegistrationRequest;
    readonly sealedOpCookie?: string;
    readonly idempotencyKey?: string;
  }): Promise<{
    readonly response: RegistrationCreateResponse;
    readonly issuedSession: IssuedSession;
  }> {
    const proofCtx =
      this.security.unsealOperationContext<SealedRegProofContext>(
        params.sealedOpCookie,
      );
    const normalizedEmail = normalizeEmailAddress(params.input.email);

    if (
      !proofCtx ||
      proofCtx.kind !== 'REG_PROOF' ||
      proofCtx.email !== normalizedEmail
    ) {
      throw new EmailVerificationRequiredError(
        'Email verification proof is missing, expired, or does not match the submitted address.',
      );
    }

    const validatedPassword =
      await this.passwordPolicy.validateAndScreenNewPassword(
        params.input.password,
      );
    const passwordHash = await this.crypto.hashPassword(validatedPassword);
    const operationScopeHash = this.crypto.sha256Hex(`REG:${proofCtx.scopeId}`);

    return this.transactions.run(async (ctx) => {
      const executeCreate = async () => {
        await this.otpService.consumeSplitProofInTransaction(ctx, {
          challengeId: proofCtx.challengeId,
          purpose: 'REGISTRATION',
          operationScopeHash,
          expectedNormalizedEmail: normalizedEmail,
        });

        const existing = await ctx.tx.account.findUnique({
          where: { normalizedEmail },
          select: { id: true },
        });
        if (existing) {
          throw new EmailUnavailableError(
            'An account with this email address already exists.',
          );
        }

        const identity = await ctx.tx.accountIdentity.create({
          data: { createdAt: ctx.startedAt },
          select: { id: true },
        });

        await ctx.tx.account.create({
          data: {
            id: identity.id,
            fullName: params.input.fullName,
            email: normalizedEmail,
            normalizedEmail,
            role: null,
            status: 'PENDING',
            emailVerifiedAt: ctx.startedAt,
            isSystemAccount: false,
            createdAt: ctx.startedAt,
            updatedAt: ctx.startedAt,
            activatedAt: null,
            version: 1,
          },
        });

        await ctx.tx.passwordCredential.create({
          data: {
            accountId: identity.id,
            passwordHash,
            createdAt: ctx.startedAt,
            passwordChangedAt: ctx.startedAt,
          },
        });

        const readableRequestId =
          await this.repository.allocateReadableRequestId(ctx);
        const createdRequest = await ctx.tx.registrationRequest.create({
          data: {
            readableRequestId,
            applicantIdentityId: identity.id,
            fullName: params.input.fullName,
            email: normalizedEmail,
            requestedRole: params.input.requestedRole,
            status: 'PENDING',
            createdAt: ctx.startedAt,
            version: 1,
          },
        });

        await this.notifyReviewersOnSubmission(ctx, {
          registrationId: createdRequest.id,
          readableRequestId,
          applicantName: params.input.fullName,
          requestedRole: params.input.requestedRole,
          eventType: 'REGISTRATION_SUBMITTED',
        });

        const issuedSession =
          await this.sessionService.issueSessionInTransaction(ctx, {
            accountId: identity.id,
            scope: 'RESTRICTED_APPLICANT',
            authenticationMethod: 'LOCAL',
          });

        const payload: RegistrationCreateResponse = {
          registration: {
            id: createdRequest.id,
            requestId: createdRequest.readableRequestId,
            status: createdRequest.status,
            requestedRole:
              createdRequest.requestedRole as RequestedEmployeeRole,
          },
        };

        return { payload, issuedSession, createdRequestId: createdRequest.id };
      };

      if (params.idempotencyKey) {
        let issuedSessionResult: IssuedSession | null = null;
        const emailScope = this.crypto.sha256Hex(normalizedEmail);
        const outcome = await this.idempotency.execute({
          ctx,
          actorIdentityId: null,
          scopeType: 'REGISTRATION',
          scopeFingerprint: emailScope,
          operation: 'registration.local.create',
          idempotencyKey: params.idempotencyKey,
          canonicalPayload: {
            email: normalizedEmail,
            fullName: params.input.fullName,
            requestedRole: params.input.requestedRole,
          },
          revalidateAuthorization: async () => undefined,
          execute: async () => {
            const res = await executeCreate();
            issuedSessionResult = res.issuedSession;
            return {
              responseStatus: 201,
              resultReference: res.createdRequestId,
              resultType: 'REGISTRATION',
              safeResult: res.payload,
            };
          },
        });

        // When replaying idempotently, issue a fresh restricted session if needed for cookie consistency
        const finalSession =
          issuedSessionResult ??
          (await (async () => {
            const account = await ctx.tx.account.findUniqueOrThrow({
              where: { normalizedEmail },
              select: { id: true, status: true },
            });
            return this.sessionService.issueSessionInTransaction(ctx, {
              accountId: account.id,
              scope:
                account.status === 'ACTIVE'
                  ? 'EMPLOYEE'
                  : 'RESTRICTED_APPLICANT',
              authenticationMethod: 'LOCAL',
            });
          })());

        return {
          response: outcome.data,
          issuedSession: finalSession,
        };
      }

      const res = await executeCreate();
      return { response: res.payload, issuedSession: res.issuedSession };
    });
  }

  async completeGoogleRegistration(params: {
    readonly input: GoogleRegistrationCompleteRequest;
    readonly sealedOpCookie?: string;
  }): Promise<{
    readonly response: RegistrationCreateResponse;
    readonly issuedSession: IssuedSession;
  }> {
    const googleCtx =
      this.security.unsealOperationContext<SealedGoogleRegistrationContext>(
        params.sealedOpCookie,
      );
    if (!googleCtx || googleCtx.kind !== 'GOOGLE_REG') {
      throw new InvalidVerificationProofError(
        'Verified Google registration session has expired. Start Google sign-up again.',
      );
    }

    const normalizedEmail = normalizeEmailAddress(googleCtx.email);

    return this.transactions.run(async (ctx) => {
      const existingEmail = await ctx.tx.account.findUnique({
        where: { normalizedEmail },
        select: { id: true },
      });
      if (existingEmail) {
        throw new EmailUnavailableError(
          'An account with this email address already exists. Sign in with your existing account.',
        );
      }

      const existingGoogle = await ctx.tx.googleIdentity.findUnique({
        where: {
          providerIssuer_providerSubject: {
            providerIssuer: googleCtx.issuer,
            providerSubject: googleCtx.subject,
          },
        },
        select: { id: true },
      });
      if (existingGoogle) {
        throw new EmailUnavailableError(
          'This Google identity is already registered.',
        );
      }

      const identity = await ctx.tx.accountIdentity.create({
        data: { createdAt: ctx.startedAt },
        select: { id: true },
      });

      await ctx.tx.account.create({
        data: {
          id: identity.id,
          fullName: params.input.fullName,
          email: normalizedEmail,
          normalizedEmail,
          role: null,
          status: 'PENDING',
          emailVerifiedAt: ctx.startedAt,
          isSystemAccount: false,
          createdAt: ctx.startedAt,
          updatedAt: ctx.startedAt,
          activatedAt: null,
          version: 1,
        },
      });

      await ctx.tx.googleIdentity.create({
        data: {
          accountId: identity.id,
          providerIssuer: googleCtx.issuer,
          providerSubject: googleCtx.subject,
          linkedAt: ctx.startedAt,
        },
      });

      const readableRequestId =
        await this.repository.allocateReadableRequestId(ctx);
      const createdRequest = await ctx.tx.registrationRequest.create({
        data: {
          readableRequestId,
          applicantIdentityId: identity.id,
          fullName: params.input.fullName,
          email: normalizedEmail,
          requestedRole: params.input.requestedRole,
          status: 'PENDING',
          createdAt: ctx.startedAt,
          version: 1,
        },
      });

      await this.notifyReviewersOnSubmission(ctx, {
        registrationId: createdRequest.id,
        readableRequestId,
        applicantName: params.input.fullName,
        requestedRole: params.input.requestedRole,
        eventType: 'REGISTRATION_SUBMITTED',
      });

      const issuedSession = await this.sessionService.issueSessionInTransaction(
        ctx,
        {
          accountId: identity.id,
          scope: 'RESTRICTED_APPLICANT',
          authenticationMethod: 'GOOGLE',
        },
      );

      return {
        issuedSession,
        response: {
          registration: {
            id: createdRequest.id,
            requestId: createdRequest.readableRequestId,
            status: createdRequest.status,
            requestedRole:
              createdRequest.requestedRole as RequestedEmployeeRole,
          },
        },
      };
    });
  }

  async getMyStatus(
    actor: AuthenticatedActor,
  ): Promise<ApplicantRegistrationStatus> {
    const latest = await this.repository.findLatestByApplicant(
      actor.identityId,
    );
    const req = this.policy.assertExists(latest);
    return {
      id: req.id,
      requestId: req.readableRequestId,
      fullName: req.fullName,
      email: req.email,
      requestedRole: req.requestedRole as RequestedEmployeeRole,
      status: req.status,
      rejectionReason: req.rejectionReason,
      createdAt: req.createdAt.toISOString(),
      reviewedAt: req.reviewedAt ? req.reviewedAt.toISOString() : null,
      canReapply: actor.status === 'REJECTED' && req.status === 'REJECTED',
    };
  }

  async reapply(
    actor: AuthenticatedActor,
    input: RegistrationReapplyRequest,
  ): Promise<RegistrationCreateResponse> {
    return this.transactions.run(async (ctx) => {
      const accountRows = await ctx.tx.$queryRaw<
        Array<{
          id: string;
          email: string;
          status: 'PENDING' | 'REJECTED' | 'ACTIVE';
          email_verified_at: Date | null;
        }>
      >`
        SELECT id, email, status, email_verified_at
        FROM app.accounts
        WHERE id = ${actor.accountId}::uuid
        FOR UPDATE
      `;
      const account = accountRows[0];
      if (!account) {
        throw new ResourceNotFoundError('REGISTRATION_NOT_FOUND');
      }

      const latest = await ctx.tx.registrationRequest.findFirst({
        where: { applicantIdentityId: account.id },
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      });
      this.policy.assertCanReapply(account.status, latest?.status ?? null);

      if (!account.email_verified_at) {
        throw new EmailVerificationRequiredError();
      }

      await ctx.tx.account.update({
        where: { id: account.id },
        data: {
          fullName: input.fullName,
          status: 'PENDING',
          updatedAt: ctx.startedAt,
          version: { increment: 1 },
        },
      });

      const readableRequestId =
        await this.repository.allocateReadableRequestId(ctx);
      const createdRequest = await ctx.tx.registrationRequest.create({
        data: {
          readableRequestId,
          applicantIdentityId: account.id,
          fullName: input.fullName,
          email: account.email,
          requestedRole: input.requestedRole,
          status: 'PENDING',
          createdAt: ctx.startedAt,
          version: 1,
        },
      });

      await this.notifyReviewersOnSubmission(ctx, {
        registrationId: createdRequest.id,
        readableRequestId,
        applicantName: input.fullName,
        requestedRole: input.requestedRole,
        eventType: 'REGISTRATION_REAPPLIED',
      });

      return {
        registration: {
          id: createdRequest.id,
          requestId: createdRequest.readableRequestId,
          status: createdRequest.status,
          requestedRole: createdRequest.requestedRole as RequestedEmployeeRole,
        },
      };
    });
  }

  async listRequests(
    query: RegistrationListQuery,
  ): Promise<RegistrationListResponse> {
    const { totalItems, items } = await this.repository.listRequests(query);
    return {
      items: items.map((row) => this.mapRequestItem(row)),
      pagination: calculateOffsetPaginationMeta(
        query.page,
        query.pageSize,
        totalItems,
      ),
    };
  }

  async getRequestDetail(requestId: string): Promise<RegistrationDetail> {
    const found = await this.repository.findByIdWithReviewer(requestId);
    const req = this.policy.assertExists(found);
    const mapped = this.mapRequestItem(req);
    const isPending = req.status === 'PENDING';
    return {
      ...mapped,
      availableActions: {
        approve: isPending,
        reject: isPending,
      },
    };
  }

  async getRequestHistory(
    requestId: string,
  ): Promise<RegistrationHistoryResponse> {
    const found = await this.repository.findByIdWithReviewer(requestId);
    const req = this.policy.assertExists(found);
    const rows = await this.repository.findHistoryByApplicantIdentity(
      req.applicantIdentityId,
    );
    return {
      items: rows.map((row) => this.mapRequestItem(row)),
    };
  }

  async approveRequest(params: {
    readonly actor: AuthenticatedActor;
    readonly requestId: string;
    readonly input: ApproveRegistrationRequest;
    readonly idempotencyKey?: string;
  }): Promise<RegistrationDetail> {
    return this.transactions.run(async (ctx) => {
      const executeApprove = async () => {
        const locked = this.policy.assertExists(
          await this.repository.lockForReview(ctx, params.requestId),
        );
        const { request } = locked;
        this.policy.assertReviewable(
          request.status,
          request.version,
          params.input.expectedVersion,
        );

        await ctx.tx.account.update({
          where: { id: request.applicantIdentityId },
          data: {
            status: 'ACTIVE',
            role: request.requestedRole,
            activatedAt: ctx.startedAt,
            updatedAt: ctx.startedAt,
            version: { increment: 1 },
          },
        });

        await ctx.tx.registrationRequest.update({
          where: { id: request.id },
          data: {
            status: 'APPROVED',
            reviewedById: params.actor.accountId,
            reviewedAt: ctx.startedAt,
            version: { increment: 1 },
          },
        });

        // CONFLICT-REG-003: atomically revoke restricted sessions; require fresh sign-in.
        await this.sessionService.revokeAllAccountSessionsInTransaction(
          ctx,
          request.applicantIdentityId,
        );

        const businessEventId = randomUUID();
        const reviewers =
          await this.repository.findActiveReviewersInTransaction(ctx);

        await this.notifications.emitInTransaction(ctx, {
          recipientAccountId: request.applicantIdentityId,
          recipientIdentityId: request.applicantIdentityId,
          businessEventId,
          eventType: 'REGISTRATION_APPROVED',
          category: 'REGISTRATION',
          title: 'Registration Approved',
          summary: `Your registration (${request.readableRequestId}) as ${request.requestedRole} has been approved. Sign in to access your workspace.`,
          destinationType: 'REGISTRATION',
          destinationRegistrationId: request.id,
        });

        await this.emailOutbox.enqueueInTransaction(ctx, {
          businessEventId,
          recipientIdentityId: request.applicantIdentityId,
          eventType: 'REGISTRATION_APPROVED',
          destinationEmail: request.email,
          payload: {
            recipientName: request.fullName,
            requestId: request.readableRequestId,
            requestedRole: request.requestedRole,
          },
        });

        // Initialize all 9 sync domains for newly active employee + bump reviewer domains.
        const syncTargets: Array<{
          accountId: string;
          domain: SynchronizationDomain;
        }> = ALL_EMPLOYEE_DOMAINS.map((domain) => ({
          accountId: request.applicantIdentityId,
          domain,
        }));
        for (const reviewer of reviewers) {
          syncTargets.push(
            { accountId: reviewer.id, domain: 'REGISTRATIONS' },
            { accountId: reviewer.id, domain: 'EMPLOYEES' },
          );
        }
        await this.syncRevisions.incrementInTransaction(ctx, syncTargets);

        const reviewerRecord = await ctx.tx.account.findUnique({
          where: { id: params.actor.accountId },
          select: { fullName: true },
        });

        const detail: RegistrationDetail = {
          id: request.id,
          requestId: request.readableRequestId,
          applicantIdentityId: request.applicantIdentityId,
          fullName: request.fullName,
          email: request.email,
          requestedRole: request.requestedRole,
          status: 'APPROVED',
          createdAt: ctx.startedAt.toISOString(),
          reviewedBy: {
            id: params.actor.accountId,
            fullName: reviewerRecord?.fullName ?? 'Reviewer',
          },
          reviewedAt: ctx.startedAt.toISOString(),
          rejectionReason: null,
          version: String(request.version + 1),
          availableActions: { approve: false, reject: false },
        };
        return detail;
      };

      if (params.idempotencyKey) {
        const outcome = await this.idempotency.execute({
          ctx,
          actorIdentityId: params.actor.accountId,
          scopeType: 'ACCOUNT',
          scopeFingerprint: params.actor.accountId,
          operation: `registration.approve.${params.requestId}`,
          idempotencyKey: params.idempotencyKey,
          canonicalPayload: params.input,
          revalidateAuthorization: async () => undefined,
          execute: async () => {
            const detail = await executeApprove();
            return {
              responseStatus: 200,
              resultReference: detail.id,
              resultType: 'REGISTRATION',
              safeResult: detail,
            };
          },
        });
        return outcome.data;
      }

      return executeApprove();
    });
  }

  async rejectRequest(params: {
    readonly actor: AuthenticatedActor;
    readonly requestId: string;
    readonly input: RejectRegistrationRequest;
    readonly idempotencyKey?: string;
  }): Promise<RegistrationDetail> {
    return this.transactions.run(async (ctx) => {
      const executeReject = async () => {
        const locked = this.policy.assertExists(
          await this.repository.lockForReview(ctx, params.requestId),
        );
        const { request } = locked;
        this.policy.assertReviewable(
          request.status,
          request.version,
          params.input.expectedVersion,
        );

        const rejectionReason =
          params.input.reason && params.input.reason.length > 0
            ? params.input.reason
            : null;

        await ctx.tx.account.update({
          where: { id: request.applicantIdentityId },
          data: {
            status: 'REJECTED',
            updatedAt: ctx.startedAt,
            version: { increment: 1 },
          },
        });

        await ctx.tx.registrationRequest.update({
          where: { id: request.id },
          data: {
            status: 'REJECTED',
            reviewedById: params.actor.accountId,
            reviewedAt: ctx.startedAt,
            rejectionReason,
            version: { increment: 1 },
          },
        });

        const businessEventId = randomUUID();
        const reviewers =
          await this.repository.findActiveReviewersInTransaction(ctx);

        // API-DES-001 §56: Rejection email MUST NOT include private rejectionReason.
        await this.emailOutbox.enqueueInTransaction(ctx, {
          businessEventId,
          recipientIdentityId: request.applicantIdentityId,
          eventType: 'REGISTRATION_REJECTED',
          destinationEmail: request.email,
          payload: {
            recipientName: request.fullName,
            requestId: request.readableRequestId,
          },
        });

        await this.syncRevisions.incrementInTransaction(
          ctx,
          reviewers.map((r) => ({
            accountId: r.id,
            domain: 'REGISTRATIONS' as const,
          })),
        );

        const reviewerRecord = await ctx.tx.account.findUnique({
          where: { id: params.actor.accountId },
          select: { fullName: true },
        });

        const detail: RegistrationDetail = {
          id: request.id,
          requestId: request.readableRequestId,
          applicantIdentityId: request.applicantIdentityId,
          fullName: request.fullName,
          email: request.email,
          requestedRole: request.requestedRole,
          status: 'REJECTED',
          createdAt: ctx.startedAt.toISOString(),
          reviewedBy: {
            id: params.actor.accountId,
            fullName: reviewerRecord?.fullName ?? 'Reviewer',
          },
          reviewedAt: ctx.startedAt.toISOString(),
          rejectionReason,
          version: String(request.version + 1),
          availableActions: { approve: false, reject: false },
        };
        return detail;
      };

      if (params.idempotencyKey) {
        const outcome = await this.idempotency.execute({
          ctx,
          actorIdentityId: params.actor.accountId,
          scopeType: 'ACCOUNT',
          scopeFingerprint: params.actor.accountId,
          operation: `registration.reject.${params.requestId}`,
          idempotencyKey: params.idempotencyKey,
          canonicalPayload: params.input,
          revalidateAuthorization: async () => undefined,
          execute: async () => {
            const detail = await executeReject();
            return {
              responseStatus: 200,
              resultReference: detail.id,
              resultType: 'REGISTRATION',
              safeResult: detail,
            };
          },
        });
        return outcome.data;
      }

      return executeReject();
    });
  }

  private async notifyReviewersOnSubmission(
    ctx: Parameters<
      RegistrationRepository['findActiveReviewersInTransaction']
    >[0],
    params: {
      readonly registrationId: string;
      readonly readableRequestId: string;
      readonly applicantName: string;
      readonly requestedRole: RequestedEmployeeRole;
      readonly eventType: 'REGISTRATION_SUBMITTED' | 'REGISTRATION_REAPPLIED';
    },
  ): Promise<void> {
    const reviewers =
      await this.repository.findActiveReviewersInTransaction(ctx);
    const businessEventId = randomUUID();

    for (const reviewer of reviewers) {
      await this.notifications.emitInTransaction(ctx, {
        recipientAccountId: reviewer.id,
        recipientIdentityId: reviewer.id,
        businessEventId,
        eventType: params.eventType,
        category: 'REGISTRATION',
        title:
          params.eventType === 'REGISTRATION_REAPPLIED'
            ? 'Registration Reapplied'
            : 'New Registration Request',
        summary: `${params.applicantName} requested ${params.requestedRole} access (${params.readableRequestId}).`,
        destinationType: 'REGISTRATION',
        destinationRegistrationId: params.registrationId,
      });
    }

    await this.syncRevisions.incrementInTransaction(
      ctx,
      reviewers.flatMap((reviewer) => [
        { accountId: reviewer.id, domain: 'REGISTRATIONS' as const },
        { accountId: reviewer.id, domain: 'NOTIFICATIONS' as const },
      ]),
    );
  }

  private mapRequestItem(
    row: Awaited<
      ReturnType<RegistrationRepository['findHistoryByApplicantIdentity']>
    >[number],
  ): RegistrationRequestItem {
    const reviewerName =
      row.reviewedBy?.account?.fullName ??
      row.reviewedBy?.historicalName ??
      null;

    return {
      id: row.id,
      requestId: row.readableRequestId,
      applicantIdentityId: row.applicantIdentityId,
      fullName: row.fullName,
      email: row.email,
      requestedRole: row.requestedRole as RequestedEmployeeRole,
      status: row.status,
      createdAt: row.createdAt.toISOString(),
      reviewedBy:
        row.reviewedBy && reviewerName
          ? { id: row.reviewedBy.id, fullName: reviewerName }
          : null,
      reviewedAt: row.reviewedAt ? row.reviewedAt.toISOString() : null,
      rejectionReason: row.rejectionReason,
      version: String(row.version),
    };
  }
}
