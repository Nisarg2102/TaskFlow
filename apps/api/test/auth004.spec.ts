import { generateKeyPairSync, sign } from 'node:crypto';
import { verifyGoogleIdToken } from '../src/modules/auth/google-id-token';

const { privateKey, publicKey } = generateKeyPairSync('rsa', {
  modulusLength: 2048,
});
const meta = { alg: 'RS256', kid: 'test' };
const jwks = {
  keys: [{ ...publicKey.export({ format: 'jwk' }), ...meta, use: 'sig' }],
};
const now = Math.floor(Date.now() / 1000);
const payload = {
  iss: 'https://accounts.google.com',
  aud: 'app',
  sub: 'sub',
  nonce: 'nonce',
  email: 'alice@example.org',
  email_verified: true,
  exp: now + 300,
  iat: now,
};
function token(change: Record<string, unknown> = {}) {
  const body = [meta, { ...payload, ...change }]
    .map((x) => Buffer.from(JSON.stringify(x)).toString('base64url'))
    .join('.');
  return (
    body +
    '.' +
    sign('RSA-SHA256', Buffer.from(body), privateKey).toString('base64url')
  );
}
describe('Google identity proof', () => {
  it('accepts signed claims with matching audience and nonce', () =>
    expect(verifyGoogleIdToken(token(), jwks, 'app', 'nonce')).toEqual(
      payload,
    ));
  it.each([
    { iss: 'other' },
    { aud: 'other' },
    { azp: 'other' },
    { nonce: 'other' },
    { exp: now - 1 },
    { exp: undefined },
    { email_verified: false },
    { sub: '' },
  ])('refuses %j', (change) => {
    expect(() =>
      verifyGoogleIdToken(token(change), jwks, 'app', 'nonce'),
    ).toThrow();
  });
  it('refuses an invalid signature', () =>
    expect(() =>
      verifyGoogleIdToken(
        token().split('.').slice(0, 2).join('.') + '.AA',
        jwks,
        'app',
        'nonce',
      ),
    ).toThrow());
});
