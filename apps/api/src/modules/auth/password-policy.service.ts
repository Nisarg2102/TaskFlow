import { createHash } from 'node:crypto';
import { Inject, Injectable } from '@nestjs/common';
import { newPasswordSchema } from '@tasky/contracts';
import {
  DatabaseUnavailableError,
  DomainError,
  PasswordPolicyFailedError,
} from '../../common/errors';
import { CryptographyService } from '../../infrastructure/cryptography/cryptography.service';
import { SecurityConfigService } from '../../infrastructure/security/security-config.service';

// Offline breached/common passphrases (normalized entries, normalized lowercase) for SEC-DES-001 §23.
const LOCAL_COMPROMISED_PASSPHRASES = new Set<string>([
  'passwordpassword',
  '123456789012345',
  '1234567890123456',
  'qwertyuiopasdfgh',
  'letmeinletmein1',
  'correcthorsebatterystaple',
  'changemechangeme',
  'taskflowdefault15',
  'administrator123',
  'welcome123456789',
]);

// Precomputed dummy Argon2id PHC hash to normalize login timing when an account has no local credential.
const TIMING_DEFENSE_DUMMY_PHC =
  '$argon2id$v=19$m=65536,t=3,p=1$AAAAAAAAAAAAAAAAAAAAAA$AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA';

@Injectable()
export class PasswordPolicyService {
  constructor(
    @Inject(CryptographyService)
    private readonly crypto: CryptographyService,
    @Inject(SecurityConfigService)
    private readonly security: SecurityConfigService,
  ) {}

  async validateAndScreenNewPassword(rawPassword: string): Promise<string> {
    const parsed = newPasswordSchema.safeParse(rawPassword);
    if (!parsed.success) {
      throw new PasswordPolicyFailedError(
        parsed.error.issues[0]?.message ??
          'Password must contain 8 to 128 characters.',
      );
    }

    const normalizedPassword = parsed.data;
    if (this.isLocallyCompromised(normalizedPassword)) {
      throw new PasswordPolicyFailedError(
        'This password appears in known compromised password lists. Choose a stronger passphrase.',
      );
    }

    const mode = this.security.env.HIBP_SCREENING_MODE;
    if (mode === 'online') {
      const breached = await this.checkHibpOnlineOrFallback(normalizedPassword);
      if (breached) {
        throw new PasswordPolicyFailedError(
          'This password appears in known breach disclosures. Choose a different passphrase.',
        );
      }
    }

    return normalizedPassword;
  }

  async verifyLoginTimingSafe(
    candidate: string,
    storedPhcHash: string | null,
  ): Promise<boolean> {
    if (!storedPhcHash) {
      await this.crypto
        .verifyPassword(candidate, TIMING_DEFENSE_DUMMY_PHC)
        .catch(() => false);
      return false;
    }
    return this.crypto.verifyPassword(candidate, storedPhcHash);
  }

  private isLocallyCompromised(password: string): boolean {
    const lowered = password.trim().toLowerCase();
    if (LOCAL_COMPROMISED_PASSPHRASES.has(lowered)) {
      return true;
    }
    // Reject trivial single-character repetition such as "aaaaaaaaaaaaaaa"
    if (/^(.)\1+$/u.test(lowered)) {
      return true;
    }
    return false;
  }

  private async checkHibpOnlineOrFallback(password: string): Promise<boolean> {
    const sha1Hex = createHash('sha1')
      .update(password, 'utf8')
      .digest('hex')
      .toUpperCase();
    const prefix = sha1Hex.slice(0, 5);
    const suffix = sha1Hex.slice(5);

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 3000);
    try {
      const response = await fetch(
        `https://api.pwnedpasswords.com/range/${prefix}`,
        {
          headers: { 'Add-Padding': 'true' },
          signal: controller.signal,
        },
      );
      if (!response.ok) {
        throw new Error(`HIBP HTTP ${response.status}`);
      }
      const text = await response.text();
      for (const line of text.split(/\r?\n/)) {
        const [hashSuffix, countStr] = line.split(':');
        if (hashSuffix === suffix && Number(countStr) > 0) {
          return true;
        }
      }
      return false;
    } catch (error) {
      if (error instanceof DomainError) {
        throw error;
      }
      // SEC-DES-001 §23: in production fail closed when online screening is explicitly required without fallback.
      if (this.security.env.NODE_ENV === 'production') {
        throw new DatabaseUnavailableError(
          'Password security screening service is currently unavailable.',
        );
      }
      return this.isLocallyCompromised(password);
    } finally {
      clearTimeout(timeout);
    }
  }
}
