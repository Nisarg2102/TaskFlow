import { useEffect, useState } from 'react';
import type { TaskResource, CompletedTaskItem } from '@tasky/contracts';
export const keepDeadline = { mode: 'keep', date: '', time: '' };
export type DeadlineDraft = typeof keepDeadline;
export function selectedDeadline(draft: DeadlineDraft) {
  if (draft.mode === 'keep') return undefined;
  if (draft.mode === 'remove') return null;
  const date = new Date(draft.date + 'T' + draft.time + ':00+05:30');
  return date.getTime() > Date.now() ? date.toISOString() : '';
}
const ist = new Intl.DateTimeFormat('en-IN', {
  timeZone: 'Asia/Kolkata',
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  hour: 'numeric',
  minute: '2-digit',
});
export function Deadline({
  task,
  detail = false,
}: {
  task: TaskResource | CompletedTaskItem;
  detail?: boolean;
}) {
  const condition =
    'deadlineTimeliness' in task
      ? task.deadlineTimeliness?.replace('_', ' ')
      : 'deadlineCondition' in task
        ? task.deadlineCondition
        : null;
  return (
    <div className="text-xs leading-5 text-slate-700">
      {task.deadlineAt ? (
        <>
          <time dateTime={task.deadlineAt}>
            {ist.format(new Date(task.deadlineAt))} IST
          </time>
          {condition && (
            <strong
              className={
                condition === 'Overdue' ? 'block text-[#800020]' : 'block'
              }
            >
              {condition}
            </strong>
          )}
        </>
      ) : (
        'No deadline'
      )}
      {detail && 'deadlineModifiedAt' in task && task.deadlineModifiedAt && (
        <div>
          {task.deadlineAction?.toLowerCase()} by{' '}
          {task.deadlineModifiedBy ?? 'Former employee'} ·{' '}
          {ist.format(new Date(task.deadlineModifiedAt))} IST
        </div>
      )}
    </div>
  );
}
export function useExpired(at?: string | null) {
  const [tick, refresh] = useState(0);
  useEffect(() => {
    if (!at) return;
    const ms = Date.parse(at) - Date.now();
    if (ms < 0) return;
    const timer = setTimeout(
      () => refresh((x) => x + 1),
      Math.min(ms + 1, 2147483647),
    );
    return () => clearTimeout(timer);
  }, [at, tick]);
  return !!at && Date.parse(at) < Date.now();
}
export function DeadlineFields({
  value,
  set,
  kind,
  task,
}: {
  value: DeadlineDraft;
  set: (v: DeadlineDraft) => void;
  kind: 'create' | 'edit' | 'reassign' | 'reject';
  task?: TaskResource;
}) {
  const required = kind === 'reject';
  const enabled = required || value.mode === 'set';
  const input =
    'rounded border border-slate-300 p-2 text-sm bg-white text-slate-900 min-w-0';
  return (
    <fieldset className="min-w-0 space-y-2 text-sm">
      {task && (
        <>
          <legend className="font-medium">Current Deadline</legend>
          <Deadline task={task} />
        </>
      )}
      {required ? (
        <p>Deadline passed. Set a new future deadline before rejecting.</p>
      ) : kind === 'create' ? (
        <label className="flex items-center gap-2">
          <input
            type="checkbox"
            checked={enabled}
            onChange={(e) =>
              set({ ...keepDeadline, mode: e.target.checked ? 'set' : 'keep' })
            }
          />
          Set task deadline (optional)
        </label>
      ) : (
        <label className="flex flex-wrap items-center gap-2">
          Deadline
          <select
            className={input}
            value={value.mode}
            onChange={(e) => set({ ...keepDeadline, mode: e.target.value })}
          >
            <option value="keep">Keep existing deadline</option>
            <option value="set">
              {kind === 'reassign'
                ? 'Set new deadline'
                : task?.deadlineAt
                  ? 'Edit deadline'
                  : 'Add deadline'}
            </option>
            {kind === 'edit' && task?.deadlineAt && (
              <option value="remove">Remove deadline</option>
            )}
          </select>
        </label>
      )}
      {enabled && (
        <>
          <div className="flex flex-wrap gap-3">
            {(['date', 'time'] as const).map((type) => (
              <label className="flex min-w-0 flex-col gap-1" key={type}>
                Deadline {type} (IST)
                <input
                  className={input}
                  type={type}
                  min={
                    type === 'date'
                      ? new Date(Date.now() + 19800000)
                          .toISOString()
                          .slice(0, 10)
                      : undefined
                  }
                  required
                  value={value[type]}
                  onChange={(e) =>
                    set({ ...value, mode: 'set', [type]: e.target.value })
                  }
                />
              </label>
            ))}
          </div>
          {value.date && value.time && !selectedDeadline(value) && (
            <p role="alert" className="text-[#800020]">
              Select a future date and time in IST.
            </p>
          )}
          <p className="text-xs text-slate-600">
            {task?.deadlineAt ? 'This replaces the current deadline. ' : ''}
            In-app alerts run 24 hours before, at 9 AM IST on the due date and
            once when overdue, where applicable.
          </p>
        </>
      )}
    </fieldset>
  );
}
export function DeadlineFilter({
  value,
  set,
  completed = false,
}: {
  value: string;
  set: (v: string) => void;
  completed?: boolean;
}) {
  return (
    <select
      aria-label="Deadline filter"
      className="min-w-0 w-full rounded border border-[#e2e2e2] bg-white p-2 text-sm"
      value={value}
      onChange={(e) => set(e.target.value)}
    >
      <option value="">All deadlines</option>
      <option value="NONE">No deadline</option>
      {completed ? (
        <>
          <option value="ON_TIME">Completed on time</option>
          <option value="LATE">Completed late</option>
        </>
      ) : (
        <>
          <option value="HAS">Has deadline</option>
          <option value="UPCOMING">Upcoming</option>
          <option value="TODAY">Due today</option>
          <option value="OVERDUE">Overdue</option>
        </>
      )}
    </select>
  );
}
