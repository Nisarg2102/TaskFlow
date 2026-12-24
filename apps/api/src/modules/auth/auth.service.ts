import {
  Inject,
  Injectable,
  ServiceUnavailableException,
} from '@nestjs/common';
import type {
  CsrfTokenResponse,
  GoogleOAuthIntent,
  LoginRequest,
  LoginResponse,
  ReauthenticateResponse,
  SessionResponse,
} from '@tasky/contracts';
import { normalizeEmailAddress } from '@tasky/utils';
import {
  InvalidCredentialsError,
  InvalidOAuthStateError,
  OAuthAuthenticationFailedError,
  ReauthenticationRequiredError,
} from '../../common/errors';
import type { AuthenticatedRequestContext } from '../../common/policies/authorization-context';
import { CryptographyService } from '../../infrastructure/cryptography/cryptography.service';
import { DatabaseService } from '../../infrastructure/database/database.service';
import { RATE_LIMIT_POLICIES } from '../../infrastructure/rate-limiting/rate-limit-policy.registry';
import { RateLimitService } from '../../infrastructure/rate-limiting/rate-limit.service';
import { SecurityConfigService } from '../../infrastructure/security/security-config.service';
import { TransactionCoordinator } from '../../infrastructure/transactions/transaction-coordinator';
import { GoogleOidcService } from './google-oidc.service';
import { PasswordPolicyService } from './password-policy.service';
import { SessionService, type IssuedSession } from './session.service';

export interface SealedOAuthFlowState extends Record<string, unknown> {
  readonly kind: 'GOOGLE_AUTH' | 'GOOGLE_REAUTH';
  readonly intent?: GoogleOAuthIntent;
  readonly state: string;
  readonly nonce: string;
  readonly codeVerifier: string;
  readonly accountId?: string;
  readonly sessionId?: string;
}

export interface SealedGoogleRegistrationContext extends Record<
  string,
  unknown
> {
  readonly kind: 'GOOGLE_REG';
  readonly issuer: string;
  readonly subject: string;
  readonly email: string;
  readonly suggestedFullName?: string;
}

@Injectable()
export class AuthService {
  constructor(
    @Inject(DatabaseService) private readonly database: DatabaseService,
    @Inject(TransactionCoordinator)
    private readonly transactions: TransactionCoordinator,
    @Inject(CryptographyService) private readonly crypto: CryptographyService,
    @Inject(SecurityConfigService)
    private readonly security: SecurityConfigService,
    @Inject(RateLimitService) private readonly rateLimit: RateLimitService,
    @Inject(PasswordPolicyService)
    private readonly passwordPolicy: PasswordPolicyService,
    @Inject(SessionService) private readonly sessionService: SessionService,
    @Inject(GoogleOidcService) private readonly googleOidc: GoogleOidcService,
  ) {}

  issueCsrfContext(req: AuthenticatedRequestContext): {
    readonly payload: CsrfTokenResponse;
    readonly preAuthNonceToCookie?: string;
  } {
    if (req.actor?.csrfSecretToken) {
      return { payload: { csrfToken: req.actor.csrfSecretToken } };
    }
    const nonce = req.preAuthCsrfNonce ?? this.crypto.generateToken(24);
    const csrfToken = this.security.computePreAuthCsrfToken(nonce);
    return {
      payload: { csrfToken },
      preAuthNonceToCookie: req.preAuthCsrfNonce ? undefined : nonce,
    };
  }

  // On small instances keep Argon2 from occupying every native thread.
  // Admit before reading credentials so a queued login never uses an old hash.
  private loginTail = Promise.resolve();
  private pendingLogins = 0;

  async loginWithPassword(
    input: LoginRequest,
    clientIp: string,
  ): Promise<{
    readonly response: LoginResponse;
    readonly issuedSession: IssuedSession;
  }> {
    const normalizedEmail = normalizeEmailAddress(input.email);
    const emailDigest = this.crypto.sha256Hex(normalizedEmail);

    await this.rateLimit.enforce(RATE_LIMIT_POLICIES.AUTH_LOGIN_IP, clientIp);
    await this.rateLimit.enforce(
      RATE_LIMIT_POLICIES.AUTH_LOGIN_EMAIL,
      emailDigest,
    );

    const account = await this.admitLogin(input, normalizedEmail);
    const scope =
      account.status === 'ACTIVE' ? 'EMPLOYEE' : 'RESTRICTED_APPLICANT';

    const issuedSession = await this.transactions.run((ctx) =>
      this.sessionService.issueSessionInTransaction(ctx, {
        accountId: account.id,
        scope,
        authenticationMethod: 'LOCAL',
      }),
    );

    return {
      issuedSession,
      response: {
        account: {
          id: account.id,
          fullName: account.fullName,
          role: account.role,
          status: account.status,
        },
        sessionScope: issuedSession.scope,
        csrfToken: issuedSession.csrfToken,
      },
    };
  }

  private async admitLogin(input: LoginRequest, normalizedEmail: string) {
    if (process.env.TASKFLOW_SERIAL_LOGIN !== '1') {
      return this.verifyLocalCredentials(input, normalizedEmail);
    }
    if (this.pendingLogins >= 20) throw new ServiceUnavailableException();
    this.pendingLogins++;
    const previous = this.loginTail;
    let release!: () => void;
    this.loginTail = new Promise<void>((resolve) => {
      release = resolve;
    });
    try {
      await previous;
      return await this.verifyLocalCredentials(input, normalizedEmail);
    } finally {
      this.pendingLogins--;
      release();
    }
  }

  private async verifyLocalCredentials(
    input: LoginRequest,
    normalizedEmail: string,
  ) {
    const [account] = await this.database.getReadClient().$queryRaw<
      Array<{
        id: string;
        fullName: string;
        role: LoginResponse['account']['role'];
        status: LoginResponse['account']['status'];
        passwordHash: string | null;
      }>
    >`
      SELECT a.id,a.full_name AS "fullName",a.role,a.status,p.password_hash AS "passwordHash"
      FROM app.accounts a LEFT JOIN app.password_credentials p ON p.account_id=a.id
      WHERE a.normalized_email=${normalizedEmail}
    `;
    const verified = await this.passwordPolicy.verifyLoginTimingSafe(
      input.password,
      account?.passwordHash ?? null,
    );
    if (!account || !verified) throw new InvalidCredentialsError();
    return account;
  }

  startGoogleFlow(intent: GoogleOAuthIntent): {
    readonly redirectUrl: string;
    readonly sealedStateCookie: string;
  } {
    const state = this.crypto.generateToken(24);
    const nonce = this.crypto.generateToken(24);
    const pkce = this.googleOidc.createPkcePair();

    const redirectUrl = this.googleOidc.buildAuthorizationUrl({
      state,
      nonce,
      codeChallenge: pkce.challenge,
      isReauthentication: false,
    });

    const sealedStateCookie =
      this.security.sealOperationContext<SealedOAuthFlowState>(
        {
          kind: 'GOOGLE_AUTH',
          intent,
          state,
          nonce,
          codeVerifier: pkce.verifier,
        },
        600,
      );

    return { redirectUrl, sealedStateCookie };
  }

  async completeGoogleCallback(params: {
    readonly code: string;
    readonly state: string;
    readonly sealedCookie: string | undefined;
  }): Promise<
    | {
        readonly outcome: 'AUTHENTICATED';
        readonly issuedSession: IssuedSession;
        readonly redirectPath: string;
      }
    | {
        readonly outcome: 'NEEDS_REGISTRATION_COMPLETION';
        readonly sealedRegCookie: string;
        readonly redirectPath: string;
      }
    | {
        readonly outcome: 'ACCOUNT_COLLISION_OR_UNLINKED';
        readonly redirectPath: string;
      }
  > {
    const saved = this.security.unsealOperationContext<SealedOAuthFlowState>(
      params.sealedCookie,
    );
    if (
      !saved ||
      saved.kind !== 'GOOGLE_AUTH' ||
      !params.state ||
      saved.state !== params.state
    ) {
      throw new InvalidOAuthStateError();
    }

    const identity = await this.googleOidc.exchangeAndVerify({
      code: params.code,
      codeVerifier: saved.codeVerifier,
      expectedNonce: saved.nonce,
      isReauthentication: false,
    });

    const readClient = this.database.getReadClient();
    const linked = await readClient.googleIdentity.findUnique({
      where: {
        providerIssuer_providerSubject: {
          providerIssuer: identity.issuer,
          providerSubject: identity.subject,
        },
      },
      include: {
        account: {
          select: { id: true, status: true },
        },
      },
    });

    if (linked) {
      const scope =
        linked.account.status === 'ACTIVE'
          ? 'EMPLOYEE'
          : 'RESTRICTED_APPLICANT';
      const issuedSession = await this.transactions.run((ctx) =>
        this.sessionService.issueSessionInTransaction(ctx, {
          accountId: linked.account.id,
          scope,
          authenticationMethod: 'GOOGLE',
        }),
      );
      return {
        outcome: 'AUTHENTICATED',
        issuedSession,
        redirectPath:
          scope === 'EMPLOYEE' ? '/dashboard' : '/registration-status',
      };
    }

    // SEC-DES-001 §42 & CONFLICT-AUTH-004: never auto-link based solely on email equality.
    const normalizedEmail = normalizeEmailAddress(identity.email);
    const existingByEmail = await readClient.account.findUnique({
      where: { normalizedEmail },
      select: { id: true },
    });

    if (existingByEmail) {
      return {
        outcome: 'ACCOUNT_COLLISION_OR_UNLINKED',
        redirectPath: '/login?error=use_existing_login',
      };
    }

    const sealedRegCookie =
      this.security.sealOperationContext<SealedGoogleRegistrationContext>(
        {
          kind: 'GOOGLE_REG',
          issuer: identity.issuer,
          subject: identity.subject,
          email: normalizedEmail,
          suggestedFullName: identity.fullName,
        },
        600,
      );

    return {
      outcome: 'NEEDS_REGISTRATION_COMPLETION',
      sealedRegCookie,
      redirectPath: '/register?mode=google',
    };
  }

  getCurrentSession(req: AuthenticatedRequestContext): SessionResponse {
    const actor = req.actor!;
    return {
      account: {
        id: actor.accountId,
        fullName: req.accountFullName ?? 'User',
        email: req.accountEmail ?? '',
        role: actor.role,
        status: actor.status,
      },
      sessionScope: actor.sessionScope,
      authenticationMethod: req.authenticationMethod ?? 'LOCAL',
      expiresAt: (req.sessionExpiresAt ?? new Date()).toISOString(),
      reauthenticatedAt: actor.reauthenticatedAt
        ? actor.reauthenticatedAt.toISOString()
        : null,
    };
  }

  async logout(rawSessionToken: string | undefined): Promise<void> {
    if (rawSessionToken) {
      await this.sessionService.revokeSessionByRawToken(rawSessionToken);
    }
  }

  async reauthenticateLocal(
    req: AuthenticatedRequestContext,
    password: string,
  ): Promise<{
    readonly response: ReauthenticateResponse;
    readonly issuedSession: IssuedSession;
  }> {
    const actor = req.actor!;
    await this.rateLimit.enforce(
      RATE_LIMIT_POLICIES.MUTATION_ACCOUNT,
      actor.accountId,
    );

    const account = await this.database.getReadClient().account.findUnique({
      where: { id: actor.accountId },
      include: {
        passwordCredential: { select: { passwordHash: true } },
      },
    });
    if (!account?.passwordCredential) {
      throw new ReauthenticationRequiredError(
        'Use Google reauthentication to verify your session.',
      );
    }

    const verified = await this.passwordPolicy.verifyLoginTimingSafe(
      password,
      account.passwordCredential.passwordHash,
    );
    if (!verified) {
      throw new InvalidCredentialsError(
        'Current password verification failed.',
      );
    }

    const expiresAt =
      req.sessionExpiresAt ??
      new Date(
        Date.now() +
          this.sessionService.getAbsoluteLifetimeMs(actor.sessionScope),
      );

    const issuedSession = await this.transactions.run((ctx) =>
      this.sessionService.rotateSessionOnReauthInTransaction(ctx, {
        currentSessionId: actor.sessionId,
        accountId: actor.accountId,
        scope: actor.sessionScope,
        authenticationMethod: 'LOCAL',
        preserveExpiresAt: expiresAt,
      }),
    );

    return {
      issuedSession,
      response: {
        reauthenticatedAt: new Date().toISOString(),
      },
    };
  }

  async startGoogleReauthentication(req: AuthenticatedRequestContext): Promise<{
    readonly redirectUrl: string;
    readonly sealedStateCookie: string;
  }> {
    const actor = req.actor!;
    const linked = await this.database
      .getReadClient()
      .googleIdentity.findUnique({
        where: { accountId: actor.accountId },
        select: { id: true },
      });
    if (!linked) {
      throw new OAuthAuthenticationFailedError(
        'Google identity is not linked to this account.',
      );
    }

    const state = this.crypto.generateToken(24);
    const nonce = this.crypto.generateToken(24);
    const pkce = this.googleOidc.createPkcePair();
    const redirectUrl = this.googleOidc.buildAuthorizationUrl({
      state,
      nonce,
      codeChallenge: pkce.challenge,
      isReauthentication: true,
    });

    const sealedStateCookie =
      this.security.sealOperationContext<SealedOAuthFlowState>(
        {
          kind: 'GOOGLE_REAUTH',
          state,
          nonce,
          codeVerifier: pkce.verifier,
          accountId: actor.accountId,
          sessionId: actor.sessionId,
        },
        300,
      );

    return { redirectUrl, sealedStateCookie };
  }

  async completeGoogleReauthentication(params: {
    readonly req: AuthenticatedRequestContext;
    readonly code: string;
    readonly state: string;
    readonly sealedCookie: string | undefined;
  }): Promise<{
    readonly issuedSession: IssuedSession;
    readonly redirectPath: string;
  }> {
    const actor = params.req.actor!;
    const saved = this.security.unsealOperationContext<SealedOAuthFlowState>(
      params.sealedCookie,
    );
    if (
      !saved ||
      saved.kind !== 'GOOGLE_REAUTH' ||
      saved.state !== params.state ||
      saved.accountId !== actor.accountId ||
      saved.sessionId !== actor.sessionId
    ) {
      throw new InvalidOAuthStateError();
    }

    const identity = await this.googleOidc.exchangeAndVerify({
      code: params.code,
      codeVerifier: saved.codeVerifier,
      expectedNonce: saved.nonce,
      isReauthentication: true,
    });

    const linked = await this.database
      .getReadClient()
      .googleIdentity.findUnique({
        where: { accountId: actor.accountId },
        select: { providerIssuer: true, providerSubject: true },
      });
    if (
      !linked ||
      linked.providerIssuer !== identity.issuer ||
      linked.providerSubject !== identity.subject
    ) {
      throw new OAuthAuthenticationFailedError(
        'Reauthenticated Google account does not match current signed-in employee.',
      );
    }

    const expiresAt =
      params.req.sessionExpiresAt ??
      new Date(
        Date.now() +
          this.sessionService.getAbsoluteLifetimeMs(actor.sessionScope),
      );

    const issuedSession = await this.transactions.run((ctx) =>
      this.sessionService.rotateSessionOnReauthInTransaction(ctx, {
        currentSessionId: actor.sessionId,
        accountId: actor.accountId,
        scope: actor.sessionScope,
        authenticationMethod: 'GOOGLE',
        preserveExpiresAt: expiresAt,
      }),
    );

    return {
      issuedSession,
      redirectPath: '/profile?reauthenticated=true',
    };
  }
}
