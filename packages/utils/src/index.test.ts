import { describe, expect, it } from 'vitest';
import {
  asiaKolkataDateRangeToUtcBounds,
  calculateOffsetPaginationMeta,
  compareCalendarDates,
  formatCalendarDate,
  formatReadableIdentifier,
  formatTimestampDateKolkata,
  hasControlCharacters,
  hasNonWhitespaceText,
  isValidCalendarDate,
  isValidReadableIdentifier,
  normalizeEmailAddress,
  normalizeEntityName,
  normalizeWhitespace,
  unicodeCodePointLength,
} from './index';

describe('entity name normalization', () => {
  it('trims, collapses whitespace and uppercases', () => {
    expect(normalizeEntityName('  Acme  \t services  ')).toBe('ACME SERVICES');
  });
  it('returns an empty string for whitespace-only input for the caller to reject', () => {
    expect(normalizeEntityName('   ')).toBe('');
  });
});

describe('string and email utilities', () => {
  it('counts Unicode code points accurately', () => {
    expect(unicodeCodePointLength('a😀b')).toBe(3);
  });
  it('normalizes whitespace and email case without stripping provider aliases', () => {
    expect(normalizeWhitespace('  hello   world \n')).toBe('hello world');
    expect(normalizeEmailAddress('  Alice.Smith+work@Example.COM ')).toBe(
      'alice.smith+work@example.com',
    );
  });
  it('detects control characters and non-whitespace content', () => {
    expect(hasControlCharacters('abc\u0000def')).toBe(true);
    expect(hasControlCharacters('abc def')).toBe(false);
    expect(hasNonWhitespaceText('   \t\n ')).toBe(false);
    expect(hasNonWhitespaceText(' x ')).toBe(true);
  });
});

describe('date utilities', () => {
  it('validates and compares calendar dates strictly', () => {
    expect(isValidCalendarDate('2026-02-28')).toBe(true);
    expect(isValidCalendarDate('2026-02-29')).toBe(false);
    expect(compareCalendarDates('2026-12-08', '2026-12-09')).toBe(-1);
    expect(formatCalendarDate('2026-12-09')).toBe('09/12/2026');
  });
  it('converts Asia/Kolkata date ranges to UTC half-open bounds', () => {
    const { startInclusive, endExclusive } = asiaKolkataDateRangeToUtcBounds(
      '2026-12-09',
      '2026-12-09',
    );
    expect(startInclusive.toISOString()).toBe('2026-12-08T18:30:00.000Z');
    expect(endExclusive.toISOString()).toBe('2026-12-09T18:30:00.000Z');
    expect(formatTimestampDateKolkata(startInclusive)).toBe('09/12/2026');
  });
  it('rejects inverted date ranges', () => {
    expect(() =>
      asiaKolkataDateRangeToUtcBounds('2026-12-10', '2026-12-09'),
    ).toThrow(RangeError);
  });
});

describe('readable identifiers', () => {
  it('pads to at least six digits without truncating larger values', () => {
    expect(formatReadableIdentifier('TASK', 1n)).toBe('TASK-000001');
    expect(formatReadableIdentifier('REQ', 1000000n)).toBe('REQ-1000000');
    expect(formatReadableIdentifier('TASK', 9007199254740993n)).toBe(
      'TASK-9007199254740993',
    );
  });
  it('rejects zero and negative values', () => {
    expect(() => formatReadableIdentifier('REQ', 0n)).toThrow(RangeError);
    expect(() => formatReadableIdentifier('REQ', -1n)).toThrow(RangeError);
  });
  it('validates formatted readable identifiers', () => {
    expect(isValidReadableIdentifier('TASK-000001', 'TASK')).toBe(true);
    expect(isValidReadableIdentifier('TASK-000000', 'TASK')).toBe(false);
    expect(isValidReadableIdentifier('REQ-000001', 'TASK')).toBe(false);
    expect(isValidReadableIdentifier('TASK-12345', 'TASK')).toBe(false);
  });
});

describe('offset pagination calculation', () => {
  it('calculates pagination metadata accurately for empty and populated sets', () => {
    expect(calculateOffsetPaginationMeta(1, 25, 0)).toEqual({
      page: 1,
      pageSize: 25,
      totalItems: 0,
      totalPages: 0,
      hasNextPage: false,
      hasPreviousPage: false,
    });
    expect(calculateOffsetPaginationMeta(2, 25, 60)).toEqual({
      page: 2,
      pageSize: 25,
      totalItems: 60,
      totalPages: 3,
      hasNextPage: true,
      hasPreviousPage: true,
    });
  });
});
