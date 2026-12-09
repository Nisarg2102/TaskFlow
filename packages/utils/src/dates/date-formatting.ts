import { parseCalendarDate } from './date-only';

const KOLKATA_TIMEZONE = 'Asia/Kolkata';

const kolkataDateFormatter = new Intl.DateTimeFormat('en-GB', {
  timeZone: KOLKATA_TIMEZONE,
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
});

const kolkataDateTimeFormatter = new Intl.DateTimeFormat('en-GB', {
  timeZone: KOLKATA_TIMEZONE,
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  hour12: false,
});

/** Formats a YYYY-MM-DD calendar date as DD/MM/YYYY without timezone shifts. */
export function formatCalendarDate(calendarDate: string): string {
  const parts = parseCalendarDate(calendarDate);
  if (!parts) {
    throw new RangeError('Invalid calendar date');
  }
  const dd = String(parts.day).padStart(2, '0');
  const mm = String(parts.month).padStart(2, '0');
  const yyyy = String(parts.year).padStart(4, '0');
  return `${dd}/${mm}/${yyyy}`;
}

/** Formats an instant in the Asia/Kolkata business timezone as DD/MM/YYYY. */
export function formatTimestampDateKolkata(value: Date | string): string {
  const date = typeof value === 'string' ? new Date(value) : value;
  if (Number.isNaN(date.getTime())) {
    throw new RangeError('Invalid timestamp');
  }
  return kolkataDateFormatter.format(date);
}

/** Formats an instant in the Asia/Kolkata business timezone as DD/MM/YYYY, HH:mm. */
export function formatTimestampDateTimeKolkata(value: Date | string): string {
  const date = typeof value === 'string' ? new Date(value) : value;
  if (Number.isNaN(date.getTime())) {
    throw new RangeError('Invalid timestamp');
  }
  return kolkataDateTimeFormatter.format(date);
}
