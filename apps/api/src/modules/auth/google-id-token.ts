import { createPublicKey, verify } from 'node:crypto';
import { z } from 'zod';
import { OAuthAuthenticationFailedError } from '../../common/errors';

const keys = z.object({
  keys: z.array(
    z.object({
      kid: z.string().min(1),
      kty: z.literal('RSA'),
      alg: z.literal('RS256'),
      use: z.literal('sig'),
      n: z.string(),
      e: z.string(),
    }),
  ),
});
const header = z.object({ kid: z.string().min(1), alg: z.literal('RS256') });
const claims = z.object({
  iss: z.enum(['accounts.google.com', 'https://accounts.google.com']),
  aud: z.string().min(1),
  azp: z.string().optional(),
  sub: z.string().min(1),
  nonce: z.string().min(1),
  exp: z.number().int().positive(),
  iat: z.number().int().positive(),
  email: z.email(),
  email_verified: z.literal(true),
  auth_time: z.number().int().optional(),
  name: z.string().optional(),
});
export function verifyGoogleIdToken(
  token: string,
  jwks: unknown,
  audience: string,
  nonce: string,
) {
  try {
    const parts = token.split('.');
    const [head, payload, sig] = parts;
    if (parts.length !== 3 || !head || !payload || !sig) throw new Error();
    const h = header.parse(
      JSON.parse(Buffer.from(head, 'base64url').toString('utf8')),
    );
    const key = keys.parse(jwks).keys.find((k) => k.kid === h.kid);
    if (
      !key ||
      !verify(
        'RSA-SHA256',
        Buffer.from(head + '.' + payload),
        createPublicKey({ key, format: 'jwk' }),
        Buffer.from(sig, 'base64url'),
      )
    )
      throw new Error();
    const c = claims.parse(
      JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')),
    );
    const now = Date.now() / 1000;
    if (
      c.aud !== audience ||
      (c.azp !== undefined && c.azp !== audience) ||
      c.nonce !== nonce ||
      c.exp <= now ||
      c.iat > now + 60 ||
      c.iat >= c.exp
    )
      throw new Error();
    return c;
  } catch {
    throw new OAuthAuthenticationFailedError();
  }
}
