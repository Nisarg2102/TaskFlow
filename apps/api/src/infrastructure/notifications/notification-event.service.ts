import { Injectable } from '@nestjs/common';
import type {
  NotificationCategory,
  NotificationDestinationType,
  NotificationEventType,
} from '@tasky/contracts';
import type { TransactionContext } from '@tasky/database';

export interface PersistNotificationInput {
  readonly recipientAccountId: string;
  readonly recipientIdentityId: string;
  readonly businessEventId: string;
  readonly eventType: NotificationEventType;
  readonly category: NotificationCategory;
  readonly title: string;
  readonly summary: string;
  readonly destinationType: NotificationDestinationType;
  readonly destinationTaskId?: string | null;
  readonly destinationSubmissionId?: string | null;
  readonly destinationQueryId?: string | null;
  readonly destinationRegistrationId?: string | null;
  readonly destinationIdentityId?: string | null;
  readonly destinationEmailChangeId?: string | null;
  readonly affectedCount?: number | null;
  readonly affectedTaskIds?: readonly string[];
}

export interface NotificationPersistenceResult {
  readonly notificationId: string | null;
  readonly deduplicated: boolean;
}

/**
 * Persists deduplicated in-app notifications and receipts within the caller's transaction.
 */
@Injectable()
export class NotificationEventService {
  async emitInTransaction(
    ctx: TransactionContext,
    input: PersistNotificationInput,
  ): Promise<NotificationPersistenceResult> {
    const insertedReceipt = await ctx.tx.$queryRaw<Array<{ id: string }>>`
      INSERT INTO app.notification_event_receipts (
        id, business_event_id, recipient_identity_id, event_type, created_at
      )
      VALUES (
        uuidv7(),
        ${input.businessEventId}::uuid,
        ${input.recipientIdentityId}::uuid,
        ${input.eventType}::app.notification_event_type,
        ${ctx.startedAt}
      )
      ON CONFLICT (business_event_id, recipient_identity_id, event_type) DO NOTHING
      RETURNING id
    `;

    if (insertedReceipt.length === 0) {
      return { notificationId: null, deduplicated: true };
    }

    const notification = await ctx.tx.notification.create({
      data: {
        recipientAccountId: input.recipientAccountId,
        businessEventId: input.businessEventId,
        eventType: input.eventType,
        category: input.category,
        title: input.title,
        summary: input.summary,
        destinationType: input.destinationType,
        destinationTaskId: input.destinationTaskId ?? null,
        destinationSubmissionId: input.destinationSubmissionId ?? null,
        destinationQueryId: input.destinationQueryId ?? null,
        destinationRegistrationId: input.destinationRegistrationId ?? null,
        destinationIdentityId: input.destinationIdentityId ?? null,
        destinationEmailChangeId: input.destinationEmailChangeId ?? null,
        affectedCount: input.affectedCount ?? null,
        createdAt: ctx.startedAt,
      },
      select: { id: true },
    });

    if (input.affectedTaskIds && input.affectedTaskIds.length > 0) {
      const uniqueTaskIds = Array.from(new Set(input.affectedTaskIds));
      await ctx.tx.notificationEffectTask.createMany({
        data: uniqueTaskIds.map((taskId) => ({
          notificationId: notification.id,
          taskId,
        })),
        skipDuplicates: true,
      });
    }

    return { notificationId: notification.id, deduplicated: false };
  }
}
