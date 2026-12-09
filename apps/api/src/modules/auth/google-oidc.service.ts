import { createHash } from 'node:crypto';
import { Inject, Injectable, Optional } from '@nestjs/common';
import {
  DatabaseUnavailableError,
  InvalidOAuthStateError,
  OAuthAuthenticationFailedError,
} from '../../common/errors';
import { SecurityConfigService } from '../../infrastructure/security/security-config.service';

export const GOOGLE_OIDC_CLIENT = Symbol('GOOGLE_OIDC_CLIENT');

export interface VerifiedGoogleIdentity {
  readonly issuer: string;
  readonly subject: string;
  readonly email: string;
  readonly emailVerified: boolean;
  readonly authTimeEpochSeconds?: number;
  readonly fullName?: string;
}

export interface GoogleOidcClient {
  buildAuthorizationUrl(params: {
    readonly state: string;
    readonly nonce: string;
    readonly codeChallenge: string;
    readonly redirectUri: string;
    readonly promptLogin?: boolean;
  }): string;
  exchangeAndVerify(params: {
    readonly code: string;
    readonly codeVerifier: string;
    readonly expectedNonce: string;
    readonly redirectUri: string;
  }): Promise<VerifiedGoogleIdentity>;
}

const VALID_GOOGLE_ISSUERS = new Set([
  'https://accounts.google.com',
  'accounts.google.com',
]);

@Injectable()
export class GoogleOidcService {
  constructor(
    @Inject(SecurityConfigService)
    private readonly security: SecurityConfigService,
    @Optional()
    @Inject(GOOGLE_OIDC_CLIENT)
    private customClient?: GoogleOidcClient,
  ) {}

  setOidcClient(client: GoogleOidcClient): void {
    this.customClient = client;
  }

  createPkcePair(): { verifier: string; challenge: string } {
    const verifier = Buffer.from(
      `${crypto.randomUUID()}${crypto.randomUUID()}`,
      'utf8',
    ).toString('base64url');
    const challenge = createHash('sha256')
      .update(verifier, 'ascii')
      .digest('base64url');
    return { verifier, challenge };
  }

  buildAuthorizationUrl(params: {
    readonly state: string;
    readonly nonce: string;
    readonly codeChallenge: string;
    readonly isReauthentication: boolean;
  }): string {
    const redirectUri = params.isReauthentication
      ? (this.security.env.GOOGLE_REAUTH_REDIRECT_URI ??
        `${this.security.env.APP_ORIGIN}/api/v1/auth/google/reauthenticate`)
      : (this.security.env.GOOGLE_REDIRECT_URI ??
        `${this.security.env.APP_ORIGIN}/api/v1/auth/google/callback`);

    if (this.customClient) {
      return this.customClient.buildAuthorizationUrl({
        state: params.state,
        nonce: params.nonce,
        codeChallenge: params.codeChallenge,
        redirectUri,
        promptLogin: params.isReauthentication,
      });
    }

    const clientId = this.security.env.GOOGLE_CLIENT_ID;
    if (!clientId) {
      throw new DatabaseUnavailableError(
        'Google authentication is not configured in this environment.',
      );
    }

    const url = new URL('https://accounts.google.com/o/oauth2/v2/auth');
    url.searchParams.set('client_id', clientId);
    url.searchParams.set('redirect_uri', redirectUri);
    url.searchParams.set('response_type', 'code');
    url.searchParams.set('scope', 'openid email profile');
    url.searchParams.set('state', params.state);
    url.searchParams.set('nonce', params.nonce);
    url.searchParams.set('code_challenge', params.codeChallenge);
    url.searchParams.set('code_challenge_method', 'S256');
    if (params.isReauthentication) {
      url.searchParams.set('prompt', 'login');
      url.searchParams.set('max_age', '0');
    } else {
      url.searchParams.set('prompt', 'select_account');
    }
    return url.toString();
  }

  async exchangeAndVerify(params: {
    readonly code: string;
    readonly codeVerifier: string;
    readonly expectedNonce: string;
    readonly isReauthentication: boolean;
  }): Promise<VerifiedGoogleIdentity> {
    if (!params.code) {
      throw new InvalidOAuthStateError('Missing authorization code.');
    }

    const redirectUri = params.isReauthentication
      ? (this.security.env.GOOGLE_REAUTH_REDIRECT_URI ??
        `${this.security.env.APP_ORIGIN}/api/v1/auth/google/reauthenticate`)
      : (this.security.env.GOOGLE_REDIRECT_URI ??
        `${this.security.env.APP_ORIGIN}/api/v1/auth/google/callback`);

    let identity: VerifiedGoogleIdentity;
    if (this.customClient) {
      identity = await this.customClient.exchangeAndVerify({
        code: params.code,
        codeVerifier: params.codeVerifier,
        expectedNonce: params.expectedNonce,
        redirectUri,
      });
    } else {
      identity = await this.exchangeLiveGoogleCode({
        code: params.code,
        codeVerifier: params.codeVerifier,
        expectedNonce: params.expectedNonce,
        redirectUri,
      });
    }

    if (!VALID_GOOGLE_ISSUERS.has(identity.issuer)) {
      throw new OAuthAuthenticationFailedError('Invalid OIDC issuer.');
    }
    if (!identity.subject || !identity.emailVerified || !identity.email) {
      throw new OAuthAuthenticationFailedError(
        'Verified Google email and subject are required.',
      );
    }

    if (params.isReauthentication) {
      const nowSec = Math.floor(Date.now() / 1000);
      if (
        typeof identity.authTimeEpochSeconds !== 'number' ||
        nowSec - identity.authTimeEpochSeconds > 300
      ) {
        throw new OAuthAuthenticationFailedError(
          'Fresh Google authentication is required for this operation.',
        );
      }
    }

    return identity;
  }

  private async exchangeLiveGoogleCode(params: {
    readonly code: string;
    readonly codeVerifier: string;
    readonly expectedNonce: string;
    readonly redirectUri: string;
  }): Promise<VerifiedGoogleIdentity> {
    const clientId = this.security.env.GOOGLE_CLIENT_ID;
    const clientSecret = this.security.env.GOOGLE_CLIENT_SECRET;
    if (!clientId || !clientSecret) {
      throw new DatabaseUnavailableError(
        'Google authentication credentials are not configured.',
      );
    }

    const tokenResponse = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        code: params.code,
        client_id: clientId,
        client_secret: clientSecret,
        redirect_uri: params.redirectUri,
        grant_type: 'authorization_code',
        code_verifier: params.codeVerifier,
      }),
    });

    if (!tokenResponse.ok) {
      throw new OAuthAuthenticationFailedError();
    }

    const tokenPayload = (await tokenResponse.json()) as {
      id_token?: string;
    };
    if (!tokenPayload.id_token) {
      throw new OAuthAuthenticationFailedError('Missing OIDC ID token.');
    }

    const verifyResponse = await fetch(
      `https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(tokenPayload.id_token)}`,
    );
    if (!verifyResponse.ok) {
      throw new OAuthAuthenticationFailedError();
    }

    const claims = (await verifyResponse.json()) as {
      iss?: string;
      aud?: string;
      sub?: string;
      email?: string;
      email_verified?: string | boolean;
      nonce?: string;
      exp?: string;
      auth_time?: string;
      name?: string;
    };

    if (claims.aud !== clientId || claims.nonce !== params.expectedNonce) {
      throw new OAuthAuthenticationFailedError(
        'Token audience or nonce mismatch.',
      );
    }
    if (claims.exp && Number(claims.exp) * 1000 <= Date.now()) {
      throw new OAuthAuthenticationFailedError('Google ID token expired.');
    }

    return {
      issuer: claims.iss ?? '',
      subject: claims.sub ?? '',
      email: claims.email ?? '',
      emailVerified:
        claims.email_verified === true || claims.email_verified === 'true',
      authTimeEpochSeconds: claims.auth_time
        ? Number(claims.auth_time)
        : undefined,
      fullName: claims.name,
    };
  }
}
