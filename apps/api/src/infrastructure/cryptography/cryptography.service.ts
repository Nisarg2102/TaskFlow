import {
  argon2,
  createCipheriv,
  createDecipheriv,
  createHash,
  createHmac,
  randomBytes,
  timingSafeEqual,
} from 'node:crypto';
import { promisify } from 'node:util';
import { Injectable } from '@nestjs/common';

const argon2Async = promisify(argon2);

/**
 * Cryptographically strong random tokens, SHA-256 digests, HMACs, AES-256-GCM payload encryption,
 * and Argon2id password hashing using Node.js standard crypto primitives.
 */
@Injectable()
export class CryptographyService {
  generateToken(bytes = 32): string {
    return randomBytes(bytes).toString('base64url');
  }

  sha256Hex(value: string): string {
    return createHash('sha256').update(value, 'utf8').digest('hex');
  }

  hmacSha256Hex(key: Buffer | string, value: string, version = 'v1'): string {
    const digest = createHmac('sha256', key)
      .update(value, 'utf8')
      .digest('hex');
    return `${version}:${digest}`;
  }

  verifyVersionedHmac(
    key: Buffer | string,
    value: string,
    versionedDigest: string,
    expectedVersion = 'v1',
  ): boolean {
    const expected = this.hmacSha256Hex(key, value, expectedVersion);
    const left = Buffer.from(expected, 'utf8');
    const right = Buffer.from(versionedDigest, 'utf8');
    return left.length === right.length && timingSafeEqual(left, right);
  }

  /**
   * AES-256-GCM authenticated encryption with key version header (for outbox protected_payload).
   */
  encryptProtectedPayload(
    plaintext: Buffer | string,
    key: Buffer,
    keyVersion = 1,
  ): Buffer {
    if (key.length !== 32) {
      throw new RangeError('Encryption key must be 32 bytes');
    }
    const iv = randomBytes(12);
    const cipher = createCipheriv('aes-256-gcm', key, iv);
    const input =
      typeof plaintext === 'string'
        ? Buffer.from(plaintext, 'utf8')
        : plaintext;
    const encrypted = Buffer.concat([cipher.update(input), cipher.final()]);
    const tag = cipher.getAuthTag();
    const header = Buffer.alloc(2);
    header.writeUInt16BE(keyVersion, 0);
    return Buffer.concat([header, iv, tag, encrypted]);
  }

  decryptProtectedPayload(
    blob: Buffer,
    resolveKey: (version: number) => Buffer | undefined,
  ): Buffer {
    if (blob.length < 2 + 12 + 16) {
      throw new Error('Malformed encrypted payload');
    }
    const keyVersion = blob.readUInt16BE(0);
    const key = resolveKey(keyVersion);
    if (!key || key.length !== 32) {
      throw new Error('Unavailable decryption key version');
    }
    const iv = blob.subarray(2, 14);
    const tag = blob.subarray(14, 30);
    const ciphertext = blob.subarray(30);
    const decipher = createDecipheriv('aes-256-gcm', key, iv);
    decipher.setAuthTag(tag);
    return Buffer.concat([decipher.update(ciphertext), decipher.final()]);
  }

  async hashPassword(password: string): Promise<string> {
    const memory = 65536;
    const passes = 3;
    const parallelism = 1;
    const nonce = randomBytes(16);
    const digest = await argon2Async('argon2id', {
      message: password,
      nonce,
      parallelism,
      tagLength: 32,
      memory,
      passes,
    });
    const saltB64 = nonce.toString('base64').replace(/=+$/u, '');
    const hashB64 = Buffer.from(digest).toString('base64').replace(/=+$/u, '');
    return `$argon2id$v=19$m=${memory},t=${passes},p=${parallelism}$${saltB64}$${hashB64}`;
  }

  async verifyPassword(password: string, phcHash: string): Promise<boolean> {
    const parts = phcHash.split('$');
    if (parts.length !== 6 || parts[1] !== 'argon2id') {
      return false;
    }
    const params = Object.fromEntries(
      parts[3].split(',').map((entry) => {
        const [k, v] = entry.split('=');
        return [k, Number(v)];
      }),
    );
    const salt = Buffer.from(parts[4], 'base64');
    const expected = Buffer.from(parts[5], 'base64');
    if (
      !Number.isInteger(params.m) ||
      !Number.isInteger(params.t) ||
      !Number.isInteger(params.p) ||
      expected.length === 0
    ) {
      return false;
    }
    const derived = await argon2Async('argon2id', {
      message: password,
      nonce: salt,
      parallelism: params.p,
      tagLength: expected.length,
      memory: params.m,
      passes: params.t,
    });
    const actual = Buffer.from(derived);
    return (
      actual.length === expected.length && timingSafeEqual(actual, expected)
    );
  }
}
