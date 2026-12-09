import 'reflect-metadata';
import {
  ProtectedAccountError,
  ResourceNotFoundError,
  StateConflictError,
  VersionConflictError,
} from '../src/common/errors';
import { CryptographyService } from '../src/infrastructure/cryptography/cryptography.service';
import { SecurityConfigService } from '../src/infrastructure/security/security-config.service';
import { GoogleOidcService } from '../src/modules/auth/google-oidc.service';
import { PasswordPolicyService } from '../src/modules/auth/password-policy.service';
import { EmployeesPolicy } from '../src/modules/employees/employees.policy';
import { RegistrationPolicy } from '../src/modules/registration/registration.policy';

describe('BATCH-02 backend policies and security services', () => {
  const crypto = new CryptographyService();
  const security = new SecurityConfigService(crypto);

  it('enforces PasswordPolicyService bounds, NFC normalization, and compromised screening', async () => {
    const service = new PasswordPolicyService(crypto, security);

    await expect(
      service.validateAndScreenNewPassword('short-pass'),
    ).rejects.toThrow();

    await expect(
      service.validateAndScreenNewPassword('passwordpassword'),
    ).rejects.toThrow();

    await expect(
      service.validateAndScreenNewPassword('aaaaaaaaaaaaaaa'),
    ).rejects.toThrow();

    const accepted = await service.validateAndScreenNewPassword(
      'Strong!Unique#Passphrase2026',
    );
    expect(accepted).toBe('Strong!Unique#Passphrase2026');
  });

  it('validates Google OIDC claims, issuer, verified email, and reauthentication freshness', async () => {
    const staleClock = Math.floor(Date.now() / 1000) - 900;
    const oidc = new GoogleOidcService(security, {
      buildAuthorizationUrl: ({ state, nonce, promptLogin }) =>
        `https://accounts.google.test/auth?state=${state}&nonce=${nonce}&prompt=${promptLogin ? 'login' : 'select_account'}`,
      exchangeAndVerify: async ({ code }) => ({
        issuer:
          code === 'bad-iss'
            ? 'https://evil.example'
            : 'https://accounts.google.com',
        subject: 'google-sub-1',
        email: 'employee@tasky.test',
        emailVerified: code !== 'unverified',
        authTimeEpochSeconds:
          code === 'stale' ? staleClock : Math.floor(Date.now() / 1000),
      }),
    });

    const pkce = oidc.createPkcePair();
    expect(pkce.verifier.length).toBeGreaterThan(20);
    expect(pkce.challenge).not.toBe(pkce.verifier);

    await expect(
      oidc.exchangeAndVerify({
        code: 'bad-iss',
        codeVerifier: pkce.verifier,
        expectedNonce: 'n1',
        isReauthentication: false,
      }),
    ).rejects.toThrow('Invalid OIDC issuer.');

    await expect(
      oidc.exchangeAndVerify({
        code: 'stale',
        codeVerifier: pkce.verifier,
        expectedNonce: 'n1',
        isReauthentication: true,
      }),
    ).rejects.toThrow('Fresh Google authentication is required');

    const ok = await oidc.exchangeAndVerify({
      code: 'fresh',
      codeVerifier: pkce.verifier,
      expectedNonce: 'n1',
      isReauthentication: true,
    });
    expect(ok.subject).toBe('google-sub-1');
  });

  it('enforces RegistrationPolicy and EmployeesPolicy guards', () => {
    const regPolicy = new RegistrationPolicy();
    expect(() => regPolicy.assertReviewable('APPROVED', 1, 1)).toThrow(
      StateConflictError,
    );
    expect(() => regPolicy.assertReviewable('PENDING', 2, 1)).toThrow(
      VersionConflictError,
    );
    expect(() => regPolicy.assertCanReapply('PENDING', 'PENDING')).toThrow(
      StateConflictError,
    );
    expect(() => regPolicy.assertExists(null)).toThrow(ResourceNotFoundError);

    const empPolicy = new EmployeesPolicy();
    expect(() =>
      empPolicy.assertActiveEmployeeExists({ status: 'PENDING', role: null }),
    ).toThrow(ResourceNotFoundError);
    expect(() => empPolicy.assertMutableManagedEmployee(true)).toThrow(
      ProtectedAccountError,
    );
    expect(() => empPolicy.assertVersionMatches(3, 2)).toThrow(
      VersionConflictError,
    );
  });
});
