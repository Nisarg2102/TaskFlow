import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { randomBytes } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { CryptographyService } from '../../apps/api/dist/infrastructure/cryptography/cryptography.service.js';

test('Local encrypted invitation queue sends once per role, redacts proofs and retries safely', async () => {
  const file = mkdtempSync(tmpdir() + '/tf-setup-') + '/queue';
  const key = randomBytes(32);
  const env = {
    APP_ORIGIN: 'https://example.invalid',
    OUTBOX_ENCRYPTION_KEY: key.toString('hex'),
    RESEND_API_KEY: 'test',
    RESEND_FROM_EMAIL: 'support@example.invalid',
  };
  const rows = {
    ADMIN: { email: 'one@example.invalid', fullName: 'Test Admin' },
    HEAD: { email: 'two@example.invalid', fullName: 'Test Head' },
  };
  const prepared = spawnSync(
    process.execPath,
    ['scripts/ops/initial-access.mjs', 'prepare', file],
    { env, input: JSON.stringify(rows) },
  );
  assert.equal(prepared.status, 0);
  const crypto = new CryptographyService();
  const read = () =>
    JSON.parse(
      crypto
        .decryptProtectedPayload(readFileSync(file), () => key)
        .toString('utf8'),
    );
  const { manifest } = read();
  const sent = [];
  const original = global.fetch;
  const argv = process.argv;
  const prev = process.env;
  try {
    process.env = { ...env, TASKFLOW_INVITATIONS: JSON.stringify(manifest) };
    process.argv = ['node', 'script', 'send', file];
    global.fetch = async (_, req) => {
      const body = JSON.parse(req.body);
      const token = body.text.split('/activate#')[1].split('\n')[0];
      const role = sent.length ? 'HEAD' : 'ADMIN';
      assert.equal(crypto.sha256Hex(token), manifest[role].digest);
      assert.equal(body.to[0], rows[role].email);
      assert.ok(body.html.includes('/activate#' + token));
      sent.push(role);
      return Response.json({ id: role });
    };
    await import('./initial-access.mjs?first');
    await import('./initial-access.mjs?retry');
    assert.deepEqual(sent, ['ADMIN', 'HEAD']);
    assert.deepEqual(read().pending, {
      ADMIN: { accepted: 'ADMIN' },
      HEAD: { accepted: 'HEAD' },
    });
  } finally {
    process.env = prev;
    process.argv = argv;
    global.fetch = original;
  }
});
