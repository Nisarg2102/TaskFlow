import { createDecipheriv } from 'node:crypto';
import { Injectable } from '@nestjs/common';
import type { NotificationEventType } from '@tasky/contracts';

const DEV_ONLY_OUTBOX_KEY_HEX =
  '0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef';

export interface RenderedEmailContent {
  readonly subject: string;
  readonly html: string;
  readonly text: string;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

@Injectable()
export class EmailTemplateRenderer {
  private readonly encryptionKey: Buffer;

  constructor(outboxEncryptionKeyHex?: string, nodeEnv = 'development') {
    if (nodeEnv === 'production' && !outboxEncryptionKeyHex) {
      throw new Error('OUTBOX_ENCRYPTION_KEY is required in production');
    }
    this.encryptionKey = Buffer.from(
      outboxEncryptionKeyHex ?? DEV_ONLY_OUTBOX_KEY_HEX,
      'hex',
    );
  }

  decryptProtectedPayload(blob: Uint8Array | Buffer): Record<string, unknown> {
    const buf = Buffer.isBuffer(blob) ? blob : Buffer.from(blob);
    if (buf.length < 30) {
      throw new Error('Malformed encrypted outbox payload');
    }
    const keyVersion = buf.readUInt16BE(0);
    if (keyVersion !== 1) {
      throw new Error(`Unsupported key version ${keyVersion}`);
    }
    const iv = buf.subarray(2, 14);
    const tag = buf.subarray(14, 30);
    const ciphertext = buf.subarray(30);
    const decipher = createDecipheriv('aes-256-gcm', this.encryptionKey, iv);
    decipher.setAuthTag(tag);
    const plaintext = Buffer.concat([
      decipher.update(ciphertext),
      decipher.final(),
    ]);
    return JSON.parse(plaintext.toString('utf8')) as Record<string, unknown>;
  }

  render(params: {
    readonly eventType: NotificationEventType;
    readonly payload: unknown;
    readonly protectedPayload: Uint8Array | Buffer | null;
  }): RenderedEmailContent {
    const publicData =
      params.payload &&
      typeof params.payload === 'object' &&
      !Array.isArray(params.payload)
        ? (params.payload as Record<string, unknown>)
        : {};
    const secretData = params.protectedPayload
      ? this.decryptProtectedPayload(params.protectedPayload)
      : {};
    const data = { ...publicData, ...secretData };
    const recipientName =
      typeof data.recipientName === 'string' && data.recipientName.trim()
        ? data.recipientName.trim()
        : 'User';

    switch (params.eventType) {
      case 'REGISTRATION_OTP': {
        const otp = String(data.otp ?? '');
        return this.wrapOtpEmail(
          'TaskFlow Email Verification Code',
          recipientName,
          'Use the six-digit verification code below to continue your TaskFlow registration:',
          otp,
          Number(data.expiresMinutes ?? 5),
        );
      }
      case 'PASSWORD_RECOVERY_OTP': {
        const otp = String(data.otp ?? '');
        return this.wrapOtpEmail(
          data.passwordChange === true
            ? 'TaskFlow Password Change Code'
            : 'TaskFlow Password Recovery Code',
          recipientName,
          data.passwordChange === true
            ? 'Use this code to change your TaskFlow password. Do not share this code.'
            : 'Use the six-digit verification code below to verify your password recovery request:',
          otp,
          Number(data.expiresMinutes ?? 5),
        );
      }
      case 'SELF_EMAIL_CHANGE_OTP':
      case 'MANAGER_EMAIL_CHANGE_INITIATED': {
        const otp = String(data.otp ?? '');
        const intro =
          params.eventType === 'MANAGER_EMAIL_CHANGE_INITIATED'
            ? 'An administrator initiated an email address change for your TaskFlow account. Enter this code to verify your new email:'
            : 'Use the verification code below to confirm your new TaskFlow email address:';
        return this.wrapOtpEmail(
          'TaskFlow Email Change Verification Code',
          recipientName,
          intro,
          otp,
          Number(data.expiresMinutes ?? 5),
        );
      }
      case 'REGISTRATION_APPROVED': {
        const requestId = String(data.requestId ?? '');
        const role = String(data.requestedRole ?? 'EMPLOYEE');
        return {
          subject: 'Your TaskFlow Registration Has Been Approved',
          html: `<p>Hello ${escapeHtml(recipientName)},</p><p>Your TaskFlow registration request (${escapeHtml(requestId)}) for the <strong>${escapeHtml(role)}</strong> role has been approved.</p><p>Please sign in to access your workspace.</p>`,
          text: `Hello ${recipientName},\n\nYour TaskFlow registration request (${requestId}) for the ${role} role has been approved. Please sign in to access your workspace.`,
        };
      }
      case 'REGISTRATION_REJECTED': {
        // API-DES-001 §56: Decision notification must omit private rejection reason.
        const requestId = String(data.requestId ?? '');
        return {
          subject: 'Update on Your TaskFlow Registration Request',
          html: `<p>Hello ${escapeHtml(recipientName)},</p><p>Your TaskFlow registration request (${escapeHtml(requestId)}) was not approved.</p><p>Sign in to view details in your registration status page.</p>`,
          text: `Hello ${recipientName},\n\nYour TaskFlow registration request (${requestId}) was not approved. Sign in to view details in your registration status page.`,
        };
      }
      case 'GOOGLE_ACCOUNT_LINKED': {
        const text =
          'Google sign-in was added to your TaskFlow account. If this wasn’t you, contact your administrator.';
        return {
          subject: 'Google account linked',
          text,
          html: '<p>' + escapeHtml(text) + '</p>',
        };
      }
      case 'PASSWORD_CHANGED':
      case 'PASSWORD_RECOVERED': {
        return {
          subject: 'Security Notice: Your TaskFlow Password Was Changed',
          html: `<p>Hello ${escapeHtml(recipientName)},</p><p>Your TaskFlow account password was updated. Active sessions were signed out. If you did not perform this change, contact an administrator immediately.</p>`,
          text: `Hello ${recipientName},\n\nYour TaskFlow account password was updated and active sessions were signed out. If you did not perform this change, contact an administrator immediately.`,
        };
      }
      case 'PREVIOUS_EMAIL_SECURITY_ALERT': {
        const newEmail = String(data.newEmail ?? '');
        return {
          subject: 'Security Notice: Account Email Address Changed',
          html: `<p>Hello ${escapeHtml(recipientName)},</p><p>The email address for your TaskFlow account was updated to ${escapeHtml(newEmail)}. Active sessions have been signed out.</p>`,
          text: `Hello ${recipientName},\n\nThe email address for your TaskFlow account was updated to ${newEmail}. Active sessions have been signed out.`,
        };
      }
      case 'NEW_EMAIL_SECURITY_ALERT':
      case 'EMAIL_CHANGE_COMMITTED': {
        return {
          subject: 'TaskFlow Email Address Updated',
          html: `<p>Hello ${escapeHtml(recipientName)},</p><p>Your TaskFlow email address update is complete. Please sign in with your new email address.</p>`,
          text: `Hello ${recipientName},\n\nYour TaskFlow email address update is complete. Please sign in with your new email address.`,
        };
      }
      default: {
        return {
          subject: 'TaskFlow Notification',
          html: `<p>Hello ${escapeHtml(recipientName)},</p><p>You have a new update in TaskFlow.</p>`,
          text: `Hello ${recipientName},\n\nYou have a new update in TaskFlow.`,
        };
      }
    }
  }

  private wrapOtpEmail(
    subject: string,
    recipientName: string,
    intro: string,
    otp: string,
    expiresMinutes: number,
  ): RenderedEmailContent {
    return {
      subject,
      html: `<p>Hello ${escapeHtml(recipientName)},</p><p>${escapeHtml(intro)}</p><p style="font-size:24px;font-weight:700;letter-spacing:4px;">${escapeHtml(otp)}</p><p>This code expires in ${expiresMinutes} minutes. Never share this code with anyone.</p>`,
      text: `Hello ${recipientName},\n\n${intro}\n\n${otp}\n\nThis code expires in ${expiresMinutes} minutes.`,
    };
  }
}
