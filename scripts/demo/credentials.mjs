import { argon2, randomBytes } from 'node:crypto';
import { open, readFile, stat } from 'node:fs/promises';
import { promisify } from 'node:util';

const credentialPath = new URL('../../.env.demo-accounts', import.meta.url);
const derive = promisify(argon2);
const roles = ['ADMIN', 'HEAD', 'HOD', 'MEMBER'];

async function hashPassword(password) {
  const nonce = randomBytes(16);
  const digest = await derive('argon2id', {
    message: password,
    nonce,
    parallelism: 1,
    tagLength: 32,
    memory: 65536,
    passes: 3,
  });
  const salt = nonce.toString('base64').replace(/=+$/u, '');
  const hash = Buffer.from(digest).toString('base64').replace(/=+$/u, '');
  return `$argon2id$v=19$m=65536,t=3,p=1$${salt}$${hash}`;
}

/**
 * Generates role credentials once and keeps them in a private gitignored file.
 * Must be called while holding the demo advisory lock.
 */
export async function loadDemoHashes(client, { dryRun = false } = {}) {
  let passwords;
  try {
    const metadata = await stat(credentialPath);
    if ((metadata.mode & 0o077) !== 0) {
      throw new Error('Demo credentials must be private to the file owner (mode 0600).');
    }
    passwords = JSON.parse(await readFile(credentialPath, 'utf8'));
    if (roles.some((role) => typeof passwords[role] !== 'string' || passwords[role].length < 16)) {
      throw new Error('Demo credential file is invalid.');
    }
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
    const { rows: [{ count }] } = await client.query(
      "SELECT count(*)::int AS count FROM app.accounts WHERE is_system_account = true",
    );
    if (count) throw new Error('Protected accounts exist but their demo credentials are missing.');
    passwords = Object.fromEntries(roles.map((role) => [role, randomBytes(24).toString('base64url')]));
    if (!dryRun) {
      const file = await open(credentialPath, 'wx', 0o600);
      try {
        await file.writeFile(JSON.stringify(passwords, null, 2) + '\n');
      } finally {
        await file.close();
      }
    }
  }
  const entries = await Promise.all(roles.map(async (role) => [role, await hashPassword(passwords[role])]));
  return Object.fromEntries(entries);
}
