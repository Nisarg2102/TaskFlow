import { RateLimitService } from '../../infrastructure/rate-limiting/rate-limit.service';
import { RATE_LIMIT_POLICIES } from '../../infrastructure/rate-limiting/rate-limit-policy.registry';
import { Inject, Injectable } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { SECURITY_LIFETIMES } from '@tasky/config';
import type { GoogleLinkDecision } from '@tasky/contracts';
import type { Prisma, TransactionContext } from '@tasky/database';
import { normalizeEmailAddress } from '@tasky/utils';
import {
  InvalidOAuthStateError,
  ReauthenticationRequiredError,
  OAuthAuthenticationFailedError,
} from '../../common/errors';
import type { AuthenticatedActor } from '../../common/policies/authorization-context';
import { CryptographyService } from '../../infrastructure/cryptography/cryptography.service';
import { DatabaseService } from '../../infrastructure/database/database.service';
import { SecurityConfigService } from '../../infrastructure/security/security-config.service';
import { RecoveryJournalCoordinator } from '../../infrastructure/recovery-journal/recovery-journal-coordinator';
import { TransactionCoordinator } from '../../infrastructure/transactions/transaction-coordinator';
import { SynchronizationRevisionService } from '../../infrastructure/synchronization/synchronization-revision.service';
import { NotificationEventService } from '../../infrastructure/notifications/notification-event.service';
import { EmailOutboxService } from '../../infrastructure/email-outbox/email-outbox.service';
import { GoogleOidcService } from './google-oidc.service';
import { SessionService } from './session.service';

type Proof = {
  accountId: string;
  sessionId: string;
  version: number;
  proof: number;
  passwordChanged: number;
  role: string | null;
  email: string;
  stateHash: string;
};
type Challenge = Proof & { kind: 'challenge'; nonce: string; verifier: string };
type Verified = Proof & {
  kind: 'verified';
  issuer: string;
  subject: string;
  verifiedEmail: string;
};
const lifetime = Math.min(
  300,
  SECURITY_LIFETIMES.reauthenticationValiditySeconds,
);

@Injectable()
export class GoogleLinkService {
  constructor(
    @Inject(RateLimitService) private readonly limits: RateLimitService,
    @Inject(DatabaseService) private readonly db: DatabaseService,
    @Inject(TransactionCoordinator)
    private readonly transactions: TransactionCoordinator,
    @Inject(SecurityConfigService)
    private readonly security: SecurityConfigService,
    @Inject(CryptographyService) private readonly crypto: CryptographyService,
    @Inject(GoogleOidcService) private readonly google: GoogleOidcService,
    @Inject(SessionService) private readonly sessions: SessionService,
    @Inject(RecoveryJournalCoordinator)
    private readonly journal: RecoveryJournalCoordinator,
    @Inject(NotificationEventService)
    private readonly notices: NotificationEventService,
    @Inject(EmailOutboxService) private readonly outbox: EmailOutboxService,
    @Inject(SynchronizationRevisionService)
    private readonly revisions: SynchronizationRevisionService,
  ) {}

  private async validate(
    tx: Prisma.TransactionClient,
    actor: AuthenticatedActor,
    prior?: Proof,
  ) {
    const session = await tx.session.findUnique({
      where: { id: actor.sessionId },
      include: {
        account: {
          include: {
            passwordCredential: { select: { passwordChangedAt: true } },
            googleIdentity: { select: { id: true } },
          },
        },
      },
    });
    const now = Date.now();
    if (
      !session ||
      session.accountId !== actor.accountId ||
      session.scope !== actor.sessionScope ||
      session.revokedAt ||
      now - session.lastActivityAt.getTime() >
        this.sessions.getIdleTimeoutMs(session.scope) ||
      session.expiresAt.getTime() <= now ||
      session.authenticationMethod !== 'LOCAL' ||
      !session.reauthenticatedAt ||
      session.reauthenticatedAt.getTime() !== actor.reauthenticatedAt?.getTime()
    )
      throw new ReauthenticationRequiredError();
    const account = session.account;
    const proof = session.reauthenticatedAt.getTime();
    const expiresAt = new Date(
      Math.min(proof + lifetime * 1000, session.expiresAt.getTime()),
    );
    if (
      proof > now ||
      expiresAt.getTime() <= now ||
      !account.passwordCredential ||
      account.passwordCredential.passwordChangedAt.getTime() > proof ||
      account.status !== 'ACTIVE' ||
      session.scope !== 'EMPLOYEE' ||
      account.role !== actor.role ||
      !account.role ||
      account.googleIdentity
    )
      throw new ReauthenticationRequiredError();
    const binding = {
      accountId: account.id,
      sessionId: session.id,
      version: account.version,
      proof,
      passwordChanged: account.passwordCredential.passwordChangedAt.getTime(),
      role: account.role,
      email: account.normalizedEmail,
    };
    if (
      prior &&
      (Object.keys(binding) as (keyof typeof binding)[]).some(
        (key) => binding[key] !== prior[key],
      )
    )
      throw new InvalidOAuthStateError();
    return { account, session, expiresAt, binding };
  }

  async start(actor: AuthenticatedActor) {
    await this.limits.enforce(
      RATE_LIMIT_POLICIES.MUTATION_ACCOUNT,
      actor.accountId,
    );
    const state = 'link.' + this.crypto.generateToken(32);
    const stateHash = this.crypto.sha256Hex(state);
    const nonce = this.crypto.generateToken(24);
    const pkce = this.google.createPkcePair();
    const redirectUrl = await this.transactions.run(async ({ tx }) => {
      const { binding, expiresAt } = await this.validate(tx, actor);
      const url = this.google.buildAuthorizationUrl({
        state,
        nonce,
        codeChallenge: pkce.challenge,
        isReauthentication: false,
      });
      const sealedContext = this.security.sealOperationContext<Challenge>(
        {
          ...binding,
          stateHash,
          kind: 'challenge',
          nonce,
          verifier: pkce.verifier,
        },
        lifetime,
      );
      await tx.googleLinkAttempt.deleteMany({
        where: { expiresAt: { lte: new Date() } },
      });
      const data = { stateHash, sealedContext, expiresAt, verified: false };
      await tx.googleLinkAttempt.upsert({
        where: { sessionId: actor.sessionId },
        create: { ...data, sessionId: actor.sessionId },
        update: { ...data, id: randomUUID() },
      });
      return url;
    });
    return { redirectUrl };
  }

  async callback(actor: AuthenticatedActor, state: string, code?: string) {
    const stateHash = this.crypto.sha256Hex(state);
    const attempts = this.db.getWriteClient().googleLinkAttempt;
    const row = await attempts.findFirst({
      where: { stateHash, sessionId: actor.sessionId, verified: false },
    });
    if (!row) throw new InvalidOAuthStateError();
    // Claim once before contacting Google. Failed or cancelled exchanges cannot be retried.
    const claim = await attempts.updateMany({
      where: { id: row.id, verified: false, stateHash },
      data: { verified: true },
    });
    if (!claim.count) throw new InvalidOAuthStateError();
    try {
      if (!code) {
        await attempts.deleteMany({ where: { id: row.id } });
        return 'cancelled';
      }
      const ctx = this.security.unsealOperationContext<Challenge>(
        row.sealedContext,
      );
      if (
        !ctx ||
        ctx.kind !== 'challenge' ||
        ctx.stateHash !== stateHash ||
        row.expiresAt <= new Date()
      )
        throw new InvalidOAuthStateError();
      await this.validate(this.db.getReadClient(), actor, ctx);
      const identity = await this.google.exchangeAndVerify({
        code,
        codeVerifier: ctx.verifier,
        expectedNonce: ctx.nonce,
        isReauthentication: false,
      });
      if (normalizeEmailAddress(identity.email) !== ctx.email)
        throw new OAuthAuthenticationFailedError();
      const { binding } = await this.validate(
        this.db.getReadClient(),
        actor,
        ctx,
      );
      const sealedContext = this.security.sealOperationContext<Verified>(
        {
          ...binding,
          stateHash,
          kind: 'verified',
          issuer: identity.issuer,
          subject: identity.subject,
          verifiedEmail: identity.email,
        },
        lifetime,
      );
      const updated = await attempts.updateMany({
        where: { id: row.id, stateHash, expiresAt: { gt: new Date() } },
        data: { sealedContext },
      });
      if (!updated.count) throw new InvalidOAuthStateError();
      return row.id;
    } catch (error) {
      await attempts.deleteMany({ where: { id: row.id } });
      throw error;
    }
  }

  private async readVerified(
    tx: Prisma.TransactionClient,
    actor: AuthenticatedActor,
    id: string,
  ) {
    const row = await tx.googleLinkAttempt.findFirst({
      where: {
        id,
        sessionId: actor.sessionId,
        verified: true,
        expiresAt: { gt: new Date() },
      },
    });
    const ctx = this.security.unsealOperationContext<Verified>(
      row?.sealedContext,
    );
    if (
      !row ||
      !ctx ||
      ctx.kind !== 'verified' ||
      ctx.stateHash !== row.stateHash ||
      normalizeEmailAddress(ctx.verifiedEmail) !== ctx.email
    )
      throw new InvalidOAuthStateError();
    const current = await this.validate(tx, actor, ctx);
    if (
      await tx.googleIdentity.findFirst({
        where: {
          providerSubject: ctx.subject,
          providerIssuer: {
            in: ['accounts.google.com', 'https://accounts.google.com'],
          },
        },
        select: { id: true },
      })
    )
      throw new OAuthAuthenticationFailedError();
    return { ...current, ctx };
  }

  async decide(actor: AuthenticatedActor, input: GoogleLinkDecision) {
    await this.limits.enforce(
      RATE_LIMIT_POLICIES.MUTATION_ACCOUNT,
      actor.accountId,
    );
    const id = input.attemptId;
    if (input.action === 'CANCEL') {
      await this.db
        .getWriteClient()
        .googleLinkAttempt.deleteMany({
          where: { id, sessionId: actor.sessionId },
        });
      return { body: { outcome: 'CANCELLED' }, status: 200 };
    }
    const { ctx, expiresAt } = await this.readVerified(
      this.db.getReadClient(),
      actor,
      id,
    );
    if (input.action === 'PREVIEW')
      return {
        body: {
          outcome: 'VERIFY',
          email: ctx.verifiedEmail,
          expiresAt: expiresAt.toISOString(),
        },
        status: 200,
      };
    const operationId = randomUUID();
    const digest = this.crypto.sha256Hex(
      JSON.stringify([
        'GOOGLE_ACCOUNT_LINKED',
        actor.accountId,
        ctx.version,
        ctx.version + 1,
        ctx.issuer,
        ctx.subject,
        id,
      ]),
    );
    const result = await this.journal.executeProtectedOperation({
      prepareInput: {
        operationId,
        recordType: 'SECURITY_STATE_CHANGE',
        actorIdentityId: actor.accountId,
        requestDigest: digest,
        planDigest: digest,
        planRevision: 1,
        targetIds: [actor.accountId],
        expectedVersions: { [actor.accountId]: ctx.version },
      },
      executeLocal: () =>
        this.transactions.run(async (transaction) => {
          const { tx } = transaction;
          const accountId = actor.accountId;
          await tx.$queryRaw`SELECT id FROM app.account_identities WHERE id=${accountId}::uuid FOR UPDATE`;
          await tx.$queryRaw`SELECT id FROM app.accounts WHERE id=${accountId}::uuid FOR UPDATE`;
          await tx.$queryRaw`SELECT account_id FROM app.password_credentials WHERE account_id=${accountId}::uuid FOR UPDATE`;
          await tx.$queryRaw`SELECT id FROM app.sessions WHERE account_id=${accountId}::uuid AND revoked_at IS NULL ORDER BY id FOR UPDATE`;
          const current = await this.readVerified(tx, actor, id);
          if (
            current.ctx.stateHash !== ctx.stateHash ||
            current.ctx.subject !== ctx.subject ||
            current.ctx.issuer !== ctx.issuer
          )
            throw new InvalidOAuthStateError();
          const consumed = await tx.googleLinkAttempt.deleteMany({
            where: {
              id,
              stateHash: ctx.stateHash,
              sessionId: actor.sessionId,
              expiresAt: { gt: new Date() },
            },
          });
          if (!consumed.count) throw new InvalidOAuthStateError();
          await tx.googleIdentity.create({
            data: {
              accountId,
              providerIssuer: ctx.issuer,
              providerSubject: ctx.subject,
              linkOperationId: operationId,
            },
          });
          await tx.account.update({
            where: { id: accountId },
            data: { version: { increment: 1 } },
          });
          await this.sessions.revokeAllAccountSessionsInTransaction(
            transaction,
            accountId,
          );
          const session = await this.sessions.issueSessionInTransaction(
            transaction,
            {
              accountId,
              scope: actor.sessionScope,
              authenticationMethod: 'LOCAL',
              expiresAt: current.session.expiresAt,
            },
          );
          await this.effects(
            transaction,
            accountId,
            current.account.email,
            operationId,
          );
          return session;
        }),
    });
    return {
      issuedSession: result.localResult,
      status: result.httpStatus,
      body: {
        outcome: result.durableConfirmed ? 'LINKED' : 'PENDING',
        operation: result.operationStatus,
      },
    };
  }

  private async effects(
    ctx: TransactionContext,
    accountId: string,
    email: string,
    businessEventId: string,
  ) {
    const event = {
      businessEventId,
      recipientIdentityId: accountId,
      eventType: 'GOOGLE_ACCOUNT_LINKED' as const,
    };
    await this.notices.emitInTransaction(ctx, {
      ...event,
      recipientAccountId: accountId,
      category: 'ACCOUNT_SECURITY',
      destinationType: 'ACCOUNT_SECURITY',
      title: 'Google account linked',
      summary:
        'Google sign-in was added to your TaskFlow account. If this wasn’t you, contact your administrator.',
    });
    await this.outbox.enqueueInTransaction(ctx, {
      ...event,
      destinationEmail: email,
      payload: {},
    });
    await this.revisions.incrementInTransaction(ctx, [
      { accountId, domain: 'PROFILE' },
      { accountId, domain: 'AUTHORIZATION' },
      { accountId, domain: 'NOTIFICATIONS' },
    ]);
  }
}
