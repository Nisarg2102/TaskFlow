// One-time, offline operator outbox. No public provisioning or resend endpoint.
import { readFileSync, writeFileSync, renameSync, existsSync } from 'node:fs';
import { randomUUID } from 'node:crypto';
import { CryptographyService } from '../../apps/api/dist/infrastructure/cryptography/cryptography.service.js';
import { ResendEmailProvider } from '../../packages/email-delivery/dist/resend-email.provider.js';

const [op, file] = process.argv.slice(2);
const crypto = new CryptographyService();
const origin = process.env.APP_ORIGIN;
const key = Buffer.from(process.env.OUTBOX_ENCRYPTION_KEY ?? '', 'hex');
if (
  !file ||
  key.length !== 32 ||
  !origin ||
  new URL(origin).origin !== origin ||
  !origin.startsWith('https://')
)
  throw Error('Invalid setup configuration');
const roles = ['ADMIN', 'HEAD'];
const read = () =>
  JSON.parse(
    crypto
      .decryptProtectedPayload(readFileSync(file), () => key)
      .toString('utf8'),
  );
function save(batch) {
  const tmp = file + '.' + randomUUID();
  writeFileSync(
    tmp,
    crypto.encryptProtectedPayload(JSON.stringify(batch), key),
    { mode: 0o600, flag: 'wx', flush: true },
  );
  renameSync(tmp, file);
}
if (op === 'prepare') {
  if (existsSync(file)) throw Error('Existing batch');
  const identities = JSON.parse(readFileSync(0, 'utf8'));
  const expires = Date.now() + 86400000;
  const manifest = { expires };
  const pending = {};
  for (const role of roles) {
    const { email, fullName } = identities[role];
    if (
      !/^[A-Za-z0-9._+-]+@[A-Za-z0-9.-]+\.[a-zA-Z]+$/.test(email) ||
      !fullName?.trim() ||
      /[<>\r\n&]/.test(fullName)
    )
      throw Error('Invalid recipient');
    const token = crypto.generateToken();
    manifest[role] = {
      fullName,
      email: email.toLowerCase(),
      digest: crypto.sha256Hex(token),
    };
    pending[role] = { token, key: randomUUID() };
  }
  if (manifest.ADMIN.email === manifest.HEAD.email)
    throw Error('Duplicate address');
  save({ origin, manifest, pending });
} else if (op === 'send') {
  const batch = read();
  if (
    origin !== batch.origin ||
    JSON.stringify(batch.manifest) !== process.env.TASKFLOW_INVITATIONS ||
    Date.now() >= batch.manifest.expires ||
    !process.env.RESEND_API_KEY ||
    !process.env.RESEND_FROM_EMAIL
  )
    throw Error('Check active batch and email configuration');
  const provider = new ResendEmailProvider(
    process.env.RESEND_API_KEY,
    process.env.RESEND_FROM_EMAIL,
  );
  for (const role of roles) {
    const job = batch.pending[role];
    if (job.accepted) continue;
    if (crypto.sha256Hex(job.token) !== batch.manifest[role].digest)
      throw Error('Invalid batch');
    const url = origin + '/activate#' + job.token;
    const { fullName, email } = batch.manifest[role];
    const name = role === 'ADMIN' ? 'Admin' : 'HOD (Head)';
    const expires = new Date(batch.manifest.expires).toLocaleString('en-IN', {
      timeZone: 'Asia/Kolkata',
      dateStyle: 'medium',
      timeStyle: 'short',
    });
    const greeting = 'Hello ' + fullName + ',';
    const intro =
      'H S Mehta & Associates has invited you to set up your TaskFlow ' +
      name +
      ' account. Use the link below to verify your email and choose your password.';
    const action = 'Verify email and set password';
    const note =
      'This personal link expires on ' +
      expires +
      ' IST. Do not forward it or share your password. Sign-in will open separately. If you did not expect this invitation, ignore it and contact your organization.';
    const result = await provider.send({
      to: email,
      idempotencyKey: job.key,
      subject: 'TaskFlow — Verify your email and set your password',
      html:
        '<p>' +
        greeting +
        '</p><p>' +
        intro +
        '</p><p><a href="' +
        url +
        '">' +
        action +
        '</a></p><p>' +
        note +
        '</p>',
      text: [greeting, intro, action, url, note].join('\n\n'),
      signal: AbortSignal.timeout(20000),
    });
    if (result.outcome !== 'ACCEPTED' || !result.providerMessageId) {
      console.error(role, result.outcome, result.errorCode);
      process.exitCode = 1;
      continue;
    }
    batch.pending[role] = { accepted: result.providerMessageId };
    save(batch);
    console.log(role, 'accepted');
  }
} else throw Error('Use prepare or send');
