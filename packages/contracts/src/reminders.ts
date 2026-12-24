import { z } from 'zod';
export const reminderKey = z.string().uuid().toLowerCase();
export const reminderList = z.strictObject({
  tasks: z
    .string()
    .transform((v) => v.split(','))
    .pipe(z.array(reminderKey).min(1).max(100)),
});
export const reminderOptions = {
  M15: 'In 15 minutes',
  M30: 'In 30 minutes',
  H1: 'In 1 hour',
  H3: 'In 3 hours',
  TOMORROW: 'Tomorrow at 9:00 AM IST',
  CUSTOM: 'Custom date and time',
} as const;
export const reminderSchedule = z.union([
  z.strictObject({ option: z.enum(['M15', 'M30', 'H1', 'H3', 'TOMORROW']) }),
  z.strictObject({
    option: z.literal('CUSTOM'),
    date: z.iso.date(),
    time: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/),
  }),
]);
export function reminderTime(s: z.infer<typeof reminderSchedule>, now: Date) {
  if (s.option === 'CUSTOM')
    return new Date(s.date + 'T' + s.time + ':00+05:30');
  if (s.option === 'TOMORROW') {
    const day = new Date(now.valueOf() + 330 * 60000 + 86400000)
      .toISOString()
      .slice(0, 10);
    return new Date(day + 'T09:00:00+05:30');
  }
  return new Date(
    now.valueOf() + { M15: 15, M30: 30, H1: 60, H3: 180 }[s.option] * 60000,
  );
}
const binding = { taskId: reminderKey, relationshipId: reminderKey };
export const createReminder = z.strictObject({
  ...binding,
  schedule: reminderSchedule,
});
export const cancelReminder = z.strictObject({
  ...binding,
  reminderId: reminderKey,
  version: z.number().int().positive(),
});
export const editReminder = cancelReminder.extend({
  schedule: reminderSchedule,
});
export type ReminderCommand =
  | z.infer<typeof createReminder>
  | z.infer<typeof cancelReminder>
  | z.infer<typeof editReminder>;
export const reminderResponse = z.object({
  now: z.iso.datetime(),
  items: z.array(
    z.object({
      ...binding,
      reminder: z
        .object({
          id: reminderKey,
          version: z.number(),
          remindAt: z.iso.datetime(),
        })
        .nullable(),
    }),
  ),
});
export type PersonalReminder = z.infer<
  typeof reminderResponse
>['items'][number];
