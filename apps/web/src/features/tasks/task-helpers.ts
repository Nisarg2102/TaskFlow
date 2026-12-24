import type { QueryClient } from '@tanstack/react-query';
import type { EmployeeRole } from '@tasky/contracts';
import {
  formatCalendarDate,
  formatTimestampDateTimeKolkata,
} from '@tasky/utils';
import { protectedQueryKey } from '../../lib/protected-cache';

const KOLKATA_ISO_FORMATTER = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Asia/Kolkata',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

/** Returns today's calendar date (YYYY-MM-DD) in Asia/Kolkata. */
export function getAsiaKolkataTodayIso(): string {
  return KOLKATA_ISO_FORMATTER.format(new Date());
}

/** Formats YYYY-MM-DD task dates as DD/MM/YYYY with safe fallback. */
export function formatTaskCalendarDate(calendarDate: string): string {
  try {
    return formatCalendarDate(calendarDate);
  } catch {
    return calendarDate;
  }
}

/** Formats ISO timestamps in Asia/Kolkata (DD/MM/YYYY, HH:mm). */
export function formatTaskTimestamp(isoTimestamp: string): string {
  try {
    return formatTimestampDateTimeKolkata(isoTimestamp);
  } catch {
    return isoTimestamp;
  }
}

export interface ParticipantDisplayInput {
  readonly fullName: string;
  readonly role?: EmployeeRole | null;
  readonly isDeleted?: boolean;
}

export function formatParticipantLabel(
  participant: ParticipantDisplayInput | null | undefined,
  fallback = 'Unassigned',
): string {
  if (!participant) {
    return fallback;
  }
  const rolePart = participant.role ? ` (${participant.role})` : '';
  const deletedPart = participant.isDeleted ? ' [Deleted]' : '';
  return `${participant.fullName}${rolePart}${deletedPart}`;
}

export async function invalidateTaskCaches(
  queryClient: QueryClient,
  accountId: string,
  epoch: number,
  taskId?: string,
): Promise<void> {
  await queryClient.invalidateQueries({
    queryKey: protectedQueryKey(accountId, epoch, 'tasks'),
  });
  await queryClient.invalidateQueries({
    queryKey: protectedQueryKey(accountId, epoch, 'notifications'),
  });
  if (taskId) {
    await queryClient.invalidateQueries({
      queryKey: protectedQueryKey(accountId, epoch, 'task', taskId),
    });
  }
}
