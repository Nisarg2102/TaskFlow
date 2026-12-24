import { expect, it } from 'vitest';
import { reminderSchedule, reminderTime, createReminder } from './reminders';
it('calculates relative intervals and the next IST morning at year and leap month boundaries', () => {
  const now = new Date('2026-12-31T18:29:59Z');
  for (const [option, minutes] of [
    ['M15', 15],
    ['M30', 30],
    ['H1', 60],
    ['H3', 180],
  ] as const)
    expect(reminderTime({ option }, now).valueOf() - now.valueOf()).toBe(
      minutes * 60000,
    );
  for (const [date, next] of [
    ['2026-12-31T18:29:59Z', '2027-01-01'],
    ['2026-12-31T18:30:00Z', '2027-01-02'],
    ['2028-02-29T08:00:00Z', '2028-03-01'],
  ])
    expect(
      reminderTime({ option: 'TOMORROW' }, new Date(date)).toISOString(),
    ).toBe(next + 'T03:30:00.000Z');
});
it('rejects missing or invalid custom values and owner overrides', () => {
  for (const [date, time] of [
    ['2026-02-29', '12:00'],
    ['2099-10-12', '24:00'],
    ['', '09:00'],
    ['2028-05-03', ''],
  ])
    expect(
      reminderSchedule.safeParse({ option: 'CUSTOM', date, time }).success,
    ).toBe(false);
  const id = '019c6274-9372-7585-a2d1-e8582f532878';
  expect(
    createReminder.safeParse({
      employeeId: id,
      taskId: id,
      relationshipId: id,
      schedule: { option: 'M15' },
    }).success,
  ).toBe(false);
});
