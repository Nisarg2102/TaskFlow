const CALENDAR_DATE_REGEX = /^(\d{4})-(\d{2})-(\d{2})$/;
const ASIA_KOLKATA_OFFSET_MINUTES = 5 * 60 + 30;
const MS_PER_MINUTE = 60_000;
const MS_PER_DAY = 86_400_000;

export interface CalendarDateParts {
  readonly year: number;
  readonly month: number;
  readonly day: number;
}

/** Parses and validates an ISO YYYY-MM-DD calendar date without timezone shifting. */
export function parseCalendarDate(value: string): CalendarDateParts | null {
  const match = CALENDAR_DATE_REGEX.exec(value);
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const probe = new Date(Date.UTC(year, month - 1, day));
  if (
    probe.getUTCFullYear() !== year ||
    probe.getUTCMonth() + 1 !== month ||
    probe.getUTCDate() !== day
  ) {
    return null;
  }
  return { year, month, day };
}

export function isValidCalendarDate(value: string): boolean {
  return parseCalendarDate(value) !== null;
}

/** Compares two YYYY-MM-DD calendar dates; returns negative, 0, or positive. */
export function compareCalendarDates(left: string, right: string): number {
  if (left === right) return 0;
  return left < right ? -1 : 1;
}

/**
 * Converts an inclusive Asia/Kolkata calendar date range to half-open UTC instants
 * [startInclusiveUtc, endExclusiveUtc) per CR-001 and API-DES-001 §144.
 * Asia/Kolkata has a fixed UTC+05:30 offset with no daylight saving transitions.
 */
export function asiaKolkataDateRangeToUtcBounds(
  fromDate: string,
  toDate: string,
): { startInclusive: Date; endExclusive: Date } {
  const startParts = parseCalendarDate(fromDate);
  const endParts = parseCalendarDate(toDate);
  if (!startParts || !endParts) {
    throw new RangeError('Invalid calendar date');
  }
  if (compareCalendarDates(fromDate, toDate) > 0) {
    throw new RangeError('Date range start must not follow end');
  }
  const offsetMs = ASIA_KOLKATA_OFFSET_MINUTES * MS_PER_MINUTE;
  const startUtcMs =
    Date.UTC(startParts.year, startParts.month - 1, startParts.day) - offsetMs;
  const endNextDayUtcMs =
    Date.UTC(endParts.year, endParts.month - 1, endParts.day) +
    MS_PER_DAY -
    offsetMs;
  return {
    startInclusive: new Date(startUtcMs),
    endExclusive: new Date(endNextDayUtcMs),
  };
}
