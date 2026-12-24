import { createCipheriv, randomBytes } from 'node:crypto';
import { describe, expect, it, vi } from 'vitest';
import { ResendEmailProvider } from '../../providers/email/resend-email.provider';
import { EmailTemplateRenderer } from './email-template.renderer';

function encryptForOutbox(
  data: Record<string, unknown>,
  keyHex: string,
): Buffer {
  const key = Buffer.from(keyHex, 'hex');
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', key, iv);
  const encrypted = Buffer.concat([
    cipher.update(Buffer.from(JSON.stringify(data), 'utf8')),
    cipher.final(),
  ]);
  const tag = cipher.getAuthTag();
  const header = Buffer.alloc(2);
  header.writeUInt16BE(1, 0);
  return Buffer.concat([header, iv, tag, encrypted]);
}

describe('EmailTemplateRenderer & ResendEmailProvider', () => {
  const keyHex =
    '0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef';

  it('decrypts protected OTP payload and never leaks rejection reason on rejected registrations', () => {
    const renderer = new EmailTemplateRenderer(keyHex, 'test');
    const encrypted = encryptForOutbox(
      { otp: '482910', expiresMinutes: 5, recipientName: 'Aditi Rao' },
      keyHex,
    );

    const otpEmail = renderer.render({
      eventType: 'REGISTRATION_OTP',
      payload: null,
      protectedPayload: encrypted,
    });
    expect(otpEmail.subject).toContain('Verification');
    expect(otpEmail.html).toContain('482910');
    expect(otpEmail.text).toContain('Aditi Rao');

    const rejectedEmail = renderer.render({
      eventType: 'REGISTRATION_REJECTED',
      payload: {
        recipientName: 'Aditi Rao',
        requestId: 'REQ-000009',
        rejectionReason: 'CONFIDENTIAL INTERNAL NOTE',
      },
      protectedPayload: null,
    });
    expect(rejectedEmail.html).not.toContain('CONFIDENTIAL INTERNAL NOTE');
    expect(rejectedEmail.text).not.toContain('CONFIDENTIAL INTERNAL NOTE');
    expect(rejectedEmail.text).toContain('REQ-000009');
  });

  it('classifies Resend HTTP 200, 429, and 400 responses safely', async () => {
    const provider = new ResendEmailProvider(
      're_test_key',
      'noreply@tasky.test',
    );
    const originalFetch = globalThis.fetch;

    try {
      globalThis.fetch = vi
        .fn()
        .mockResolvedValueOnce(
          new Response(JSON.stringify({ id: 'msg_1' }), { status: 200 }),
        ) as typeof fetch;
      const accepted = await provider.send({
        idempotencyKey: 'k1',
        to: 'a@tasky.test',
        subject: 'Hi',
        html: '<p>Hi</p>',
        text: 'Hi',
      });
      const body = vi.mocked(globalThis.fetch).mock.calls[0]?.[1]?.body;
      expect(JSON.parse(String(body))).toMatchObject({
        from: 'TaskFlow <noreply@tasky.test>',
        subject: 'Hi',
      });
      expect(accepted).toEqual({
        outcome: 'ACCEPTED',
        providerMessageId: 'msg_1',
        statusCode: 200,
      });

      globalThis.fetch = vi
        .fn()
        .mockResolvedValueOnce(
          new Response('rate limit', { status: 429 }),
        ) as typeof fetch;
      const retryable = await provider.send({
        idempotencyKey: 'k2',
        to: 'a@tasky.test',
        subject: 'Hi',
        html: '<p>Hi</p>',
        text: 'Hi',
      });
      expect(retryable.outcome).toBe('RETRYABLE_FAILURE');

      globalThis.fetch = vi
        .fn()
        .mockResolvedValueOnce(
          new Response('bad email', { status: 422 }),
        ) as typeof fetch;
      const perm = await provider.send({
        idempotencyKey: 'k3',
        to: 'a@tasky.test',
        subject: 'Hi',
        html: '<p>Hi</p>',
        text: 'Hi',
      });
      expect(perm.outcome).toBe('PERMANENT_FAILURE');
    } finally {
      globalThis.fetch = originalFetch;
    }
  });
});

it('uses the approved Google association notice without identifying data', () => {
  const notice = new EmailTemplateRenderer().render({
    eventType: 'GOOGLE_ACCOUNT_LINKED',
    payload: { recipientName: 'Private', email: 'private@example.org' },
    protectedPayload: null,
  });
  expect(notice.subject).toBe('Google account linked');
  expect(notice.text).toBe(
    'Google sign-in was added to your TaskFlow account. If this wasn’t you, contact your administrator.',
  );
  expect(notice.html).not.toMatch(/private/i);
});
