import { Inject, Injectable } from '@nestjs/common';
import { parseApiEnvironment, type ApiEnvironment } from '@tasky/config';
import { CryptographyService } from '../cryptography/cryptography.service';

// Non-production fallback secrets for isolated development and test runs only.
const DEV_ONLY_SESSION_SECRET =
  'tasky-dev-only-session-secret-not-for-production-32bytes';
const DEV_ONLY_OUTBOX_KEY_HEX =
  '0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef';

export interface SealedOperationContext<T extends Record<string, unknown>> {
  readonly payload: T;
  readonly expiresAtMs: number;
}

@Injectable()
export class SecurityConfigService {
  readonly env: ApiEnvironment;
  readonly sessionSecret: string;
  readonly outboxEncryptionKey: Buffer;
  readonly operationContextKey: Buffer;
  readonly cookieSecure: boolean;
  readonly sessionCookieName: string;
  readonly csrfCookieName: string;
  readonly operationCookieName: string;

  constructor(
    @Inject(CryptographyService)
    private readonly crypto: CryptographyService,
  ) {
    this.env = parseApiEnvironment(process.env);
    const isProd = this.env.NODE_ENV === 'production';

    if (isProd && !this.env.SESSION_SECRET) {
      throw new Error('SESSION_SECRET is required in production');
    }
    if (isProd && !this.env.OUTBOX_ENCRYPTION_KEY) {
      throw new Error('OUTBOX_ENCRYPTION_KEY is required in production');
    }

    this.sessionSecret = this.env.SESSION_SECRET ?? DEV_ONLY_SESSION_SECRET;
    this.outboxEncryptionKey = Buffer.from(
      this.env.OUTBOX_ENCRYPTION_KEY ?? DEV_ONLY_OUTBOX_KEY_HEX,
      'hex',
    );
    this.operationContextKey = Buffer.from(
      this.crypto.sha256Hex(`op_ctx:${this.sessionSecret}`),
      'hex',
    );
    this.cookieSecure = this.env.COOKIE_SECURE ?? isProd;
    this.sessionCookieName = this.cookieSecure
      ? '__Host-tasky_session'
      : 'tasky_session';
    this.csrfCookieName = this.cookieSecure
      ? '__Host-tasky_csrf_ctx'
      : 'tasky_csrf_ctx';
    this.operationCookieName = this.cookieSecure
      ? '__Host-tasky_op_ctx'
      : 'tasky_op_ctx';
  }

  computeSessionCsrfToken(sessionId: string): string {
    return this.crypto.hmacSha256Hex(
      this.sessionSecret,
      `session_csrf:${sessionId}`,
      'v1',
    );
  }

  computePreAuthCsrfToken(nonce: string): string {
    return this.crypto.hmacSha256Hex(
      this.sessionSecret,
      `preauth_csrf:${nonce}`,
      'v1',
    );
  }

  sealOperationContext<T extends Record<string, unknown>>(
    payload: T,
    ttlSeconds: number,
  ): string {
    const sealed: SealedOperationContext<T> = {
      payload,
      expiresAtMs: Date.now() + ttlSeconds * 1000,
    };
    const encrypted = this.crypto.encryptProtectedPayload(
      JSON.stringify(sealed),
      this.operationContextKey,
      1,
    );
    return encrypted.toString('base64url');
  }

  unsealOperationContext<T extends Record<string, unknown>>(
    cookieValue: string | undefined,
  ): T | null {
    if (!cookieValue) {
      return null;
    }
    try {
      const buffer = Buffer.from(cookieValue, 'base64url');
      const plaintext = this.crypto.decryptProtectedPayload(
        buffer,
        (version) => (version === 1 ? this.operationContextKey : undefined),
      );
      const parsed = JSON.parse(
        plaintext.toString('utf8'),
      ) as SealedOperationContext<T>;
      if (
        !parsed ||
        typeof parsed !== 'object' ||
        typeof parsed.expiresAtMs !== 'number' ||
        parsed.expiresAtMs <= Date.now() ||
        !parsed.payload ||
        typeof parsed.payload !== 'object'
      ) {
        return null;
      }
      return parsed.payload;
    } catch {
      return null;
    }
  }
}
