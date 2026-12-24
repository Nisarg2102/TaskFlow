import { Inject, Injectable } from '@nestjs/common';
import { SECURITY_LIFETIMES } from '@tasky/config';
import type { AuthenticationMethod, SessionScope } from '@tasky/contracts';
import type { TransactionContext } from '@tasky/database';
import { SessionExpiredError, SessionRevokedError } from '../../common/errors';
import type { AuthenticatedActor } from '../../common/policies/authorization-context';
import { CryptographyService } from '../../infrastructure/cryptography/cryptography.service';
import { DatabaseService } from '../../infrastructure/database/database.service';
import { SecurityConfigService } from '../../infrastructure/security/security-config.service';

export interface IssueSessionInput {
  readonly accountId: string;
  readonly scope: SessionScope;
  readonly authenticationMethod: AuthenticationMethod;
  readonly expiresAt?: Date;
  readonly reauthenticatedAt?: Date | null;
}

export interface IssuedSession {
  readonly sessionId: string;
  readonly rawToken: string;
  readonly csrfToken: string;
  readonly expiresAt: Date;
  readonly scope: SessionScope;
}

export interface ResolvedSessionContext {
  readonly actor: AuthenticatedActor;
  readonly accountEmail: string;
  readonly accountFullName: string;
  readonly authenticationMethod: AuthenticationMethod;
  readonly expiresAt: Date;
}

@Injectable()
export class SessionService {
  constructor(
    @Inject(DatabaseService) private readonly database: DatabaseService,
    @Inject(CryptographyService) private readonly crypto: CryptographyService,
    @Inject(SecurityConfigService)
    private readonly security: SecurityConfigService,
  ) {}

  getAbsoluteLifetimeMs(scope: SessionScope): number {
    const seconds =
      scope === 'EMPLOYEE'
        ? SECURITY_LIFETIMES.employeeAbsoluteTimeoutSeconds
        : SECURITY_LIFETIMES.applicantAbsoluteTimeoutSeconds;
    return seconds * 1000;
  }

  getIdleTimeoutMs(scope: SessionScope): number {
    const seconds =
      scope === 'EMPLOYEE'
        ? SECURITY_LIFETIMES.employeeIdleTimeoutSeconds
        : SECURITY_LIFETIMES.applicantIdleTimeoutSeconds;
    return seconds * 1000;
  }

  async issueSessionInTransaction(
    ctx: TransactionContext,
    input: IssueSessionInput,
  ): Promise<IssuedSession> {
    const rawToken = this.crypto.generateToken(32);
    const tokenHash = this.crypto.sha256Hex(rawToken);
    const now = ctx.startedAt;
    const expiresAt =
      input.expiresAt ??
      new Date(now.getTime() + this.getAbsoluteLifetimeMs(input.scope));

    const created = await ctx.tx.session.create({
      data: {
        tokenHash,
        accountId: input.accountId,
        scope: input.scope,
        authenticationMethod: input.authenticationMethod,
        createdAt: now,
        lastActivityAt: now,
        expiresAt,
        revokedAt: null,
        reauthenticatedAt: input.reauthenticatedAt ?? null,
      },
      select: { id: true, expiresAt: true, scope: true },
    });

    return {
      sessionId: created.id,
      rawToken,
      csrfToken: this.security.computeSessionCsrfToken(created.id),
      expiresAt: created.expiresAt,
      scope: created.scope,
    };
  }

  async rotateSessionOnReauthInTransaction(
    ctx: TransactionContext,
    params: {
      readonly currentSessionId: string;
      readonly accountId: string;
      readonly scope: SessionScope;
      readonly authenticationMethod: AuthenticationMethod;
      readonly preserveExpiresAt: Date;
    },
  ): Promise<IssuedSession> {
    const revoked = await ctx.tx.session.updateMany({
      where: {
        id: params.currentSessionId,
        expiresAt: { gt: new Date() },
        accountId: params.accountId,
        revokedAt: null,
      },
      data: { revokedAt: ctx.startedAt },
    });

    if (revoked.count !== 1) throw new SessionRevokedError();
    // Preserve original absolute session expiration per SEC-DES-001 §34
    const expiresAt =
      params.preserveExpiresAt.getTime() > ctx.startedAt.getTime()
        ? params.preserveExpiresAt
        : new Date(ctx.startedAt.getTime() + 60_000);

    return this.issueSessionInTransaction(ctx, {
      accountId: params.accountId,
      scope: params.scope,
      authenticationMethod: params.authenticationMethod,
      expiresAt,
      reauthenticatedAt: ctx.startedAt,
    });
  }

  async revokeAllAccountSessionsInTransaction(
    ctx: TransactionContext,
    accountId: string,
  ): Promise<void> {
    await ctx.tx.session.updateMany({
      where: { accountId, revokedAt: null },
      data: { revokedAt: ctx.startedAt },
    });
  }

  async revokeSessionByRawToken(rawToken: string): Promise<void> {
    if (!this.database.isConfigured() || !rawToken) {
      return;
    }
    const tokenHash = this.crypto.sha256Hex(rawToken);
    await this.database.getWriteClient().session.updateMany({
      where: { tokenHash, revokedAt: null },
      data: { revokedAt: new Date() },
    });
  }

  async resolveSessionFromRawToken(
    rawToken: string,
    touchActivity: boolean,
    now = new Date(),
  ): Promise<ResolvedSessionContext> {
    const tokenHash = this.crypto.sha256Hex(rawToken);
    const readClient = this.database.getReadClient();

    // Read identity and session from one snapshot on every request.
    const [session] = await readClient.$queryRaw<
      Array<{
        id: string;
        accountId: string;
        fullName: string;
        email: string;
        role: AuthenticatedActor['role'];
        status: AuthenticatedActor['status'];
        scope: SessionScope;
        authenticationMethod: AuthenticationMethod;
        lastActivityAt: Date;
        revokedAt: Date | null;
        expiresAt: Date;
        reauthenticatedAt: Date | null;
      }>
    >`
      SELECT s.id,s.account_id AS "accountId",s.scope,s.authentication_method AS "authenticationMethod",
        s.last_activity_at AS "lastActivityAt",s.revoked_at AS "revokedAt",
        s.expires_at AS "expiresAt",s.reauthenticated_at AS "reauthenticatedAt",
        a.full_name AS "fullName",a.email,a.role,a.status
      FROM app.sessions s JOIN app.accounts a ON a.id=s.account_id
      WHERE s.token_hash=${tokenHash}
    `;

    if (!session) {
      throw new SessionRevokedError('Session is invalid or signed out.');
    }
    if (session.revokedAt !== null) {
      throw new SessionRevokedError();
    }
    if (session.expiresAt <= now) {
      throw new SessionExpiredError();
    }

    const idleMs = this.getIdleTimeoutMs(session.scope);
    if (now.getTime() - session.lastActivityAt.getTime() > idleMs) {
      throw new SessionExpiredError('Session expired due to inactivity.');
    }

    const expectedScope: SessionScope =
      session.status === 'ACTIVE' ? 'EMPLOYEE' : 'RESTRICTED_APPLICANT';
    if (session.scope !== expectedScope) {
      throw new SessionRevokedError('Session scope no longer matches account.');
    }

    if (touchActivity) {
      await this.database.getWriteClient().session.updateMany({
        where: { id: session.id, revokedAt: null },
        data: { lastActivityAt: now },
      });
    }

    return {
      actor: {
        accountId: session.accountId,
        identityId: session.accountId,
        role: session.role,
        status: session.status,
        sessionId: session.id,
        sessionScope: session.scope,
        reauthenticatedAt: session.reauthenticatedAt,
        csrfSecretToken: this.security.computeSessionCsrfToken(session.id),
      },
      accountEmail: session.email,
      accountFullName: session.fullName,
      authenticationMethod: session.authenticationMethod,
      expiresAt: session.expiresAt,
    };
  }
}
