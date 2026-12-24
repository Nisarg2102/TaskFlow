import { Inject, Injectable } from '@nestjs/common';
import type { NotificationEventType } from '@tasky/contracts';
import type { Prisma, TransactionContext } from '@tasky/database';
import { normalizeEmailAddress } from '@tasky/utils';
import { CryptographyService } from '../cryptography/cryptography.service';

export interface EnqueueEmailOutboxInput {
  readonly businessEventId: string;
  readonly recipientIdentityId?: string | null;
  readonly otpChallengeId?: string | null;
  readonly eventType: NotificationEventType;
  readonly destinationEmail: string;
  readonly payload?: Prisma.InputJsonValue | null;
  readonly protectedPayloadPlaintext?: Buffer | string | null;
  readonly encryptionKey?: Buffer;
  readonly keyVersion?: number;
}

export interface EmailOutboxEnqueueResult {
  readonly outboxId: string | null;
  readonly deduplicated: boolean;
}

/**
 * Persists durable, deduplicated email outbox events inside the originating business transaction.
 */
@Injectable()
export class EmailOutboxService {
  constructor(
    @Inject(CryptographyService)
    private readonly crypto: CryptographyService,
  ) {}

  async enqueueInTransaction(
    ctx: TransactionContext,
    input: EnqueueEmailOutboxInput,
  ): Promise<EmailOutboxEnqueueResult> {
    const normalizedEmail = normalizeEmailAddress(input.destinationEmail);
    const destinationFingerprint = this.crypto.sha256Hex(normalizedEmail);

    let encryptedPayload: Buffer | null = null;
    if (input.protectedPayloadPlaintext) {
      if (!input.encryptionKey) {
        throw new Error(
          'Encryption key is required when protectedPayloadPlaintext is provided',
        );
      }
      encryptedPayload = this.crypto.encryptProtectedPayload(
        input.protectedPayloadPlaintext,
        input.encryptionKey,
        input.keyVersion ?? 1,
      );
    }

    const payloadJson =
      input.payload === undefined || input.payload === null
        ? null
        : JSON.stringify(input.payload);

    const rows = await ctx.tx.$queryRaw<Array<{ id: string }>>`
      INSERT INTO app.email_outbox (
        id,
        business_event_id,
        recipient_identity_id,
        otp_challenge_id,
        event_type,
        destination_email,
        destination_fingerprint,
        payload,
        protected_payload,
        status,
        attempt_count,
        next_attempt_at,
        created_at,
        updated_at
      )
      VALUES (
        uuidv7(),
        ${input.businessEventId}::uuid,
        ${input.recipientIdentityId ?? null}::uuid,
        ${input.otpChallengeId ?? null}::uuid,
        ${input.eventType}::app.notification_event_type,
        ${normalizedEmail},
        ${destinationFingerprint},
        ${payloadJson}::jsonb,
        ${encryptedPayload},
        'PENDING'::app.email_outbox_status,
        0,
        -- Match the database clock used by the immediate and polling claims.
        statement_timestamp(),
        statement_timestamp(),
        statement_timestamp()
      )
      ON CONFLICT (business_event_id, event_type, destination_fingerprint) DO NOTHING
      RETURNING id
    `;

    if (rows.length === 0) {
      return { outboxId: null, deduplicated: true };
    }
    ctx.pendingEmailIds?.add(rows[0].id);
    return { outboxId: rows[0].id, deduplicated: false };
  }
}
