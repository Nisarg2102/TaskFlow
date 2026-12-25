'use client';
import { createContext, useContext, useEffect, useRef, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { BellPlus, BellRing, BellOff, Pencil } from 'lucide-react';
import {
  reminderOptions,
  reminderResponse,
  reminderSchedule,
  reminderTime,
  type PersonalReminder,
  type TaskResource,
} from '@tasky/contracts';
import { ConfirmationDialog } from '../../components/dialogs/confirmation-dialog';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { useSession } from '../../providers/session-provider';
import { protectedQueryKey } from '../../lib/protected-cache';
import { displayIdentifier } from '../../lib/display-identifiers';
import { ApiClientError, createIdempotencyKey } from '../../lib/api/api-client';
import { ensureCsrfToken } from '../auth/auth.api';
import { formatTaskTimestamp } from './task-helpers';

export function usePersonalReminders(
  tasks: readonly Pick<TaskResource, 'id' | 'status'>[],
) {
  const { session, apiClient, epochVersion } = useSession();
  const ids = tasks
    .filter((t) => ['ASSIGNED', 'IN_PROGRESS', 'REOPENED'].includes(t.status))
    .map((t) => t.id)
    .join(',');
  const owner = session?.accountId ?? 'anonymous';
  const enabled = Boolean(ids && session?.role && session.role !== 'ADMIN');
  const query = useQuery({
    queryKey: protectedQueryKey(owner, epochVersion, 'tasks', 'reminders', ids),
    enabled,
    queryFn: async ({ signal }) => {
      const snapshot = (
        await apiClient.get('/reminders?tasks=' + ids, {
          signal,
          headers: { 'X-Reminder-Account': owner },
          responseSchema: reminderResponse,
        })
      ).data;
      return { ...snapshot, receivedAt: performance.now() };
    },
  });
  return {
    data: enabled && !query.isError ? query.data : undefined,
    notice:
      enabled && query.isError ? (
        <p role="alert">
          Could not load personal reminders.{' '}
          <Button variant="outline" onClick={() => void query.refetch()}>
            Retry
          </Button>
        </p>
      ) : null,
  };
}
type Task = Pick<TaskResource, 'id' | 'taskId' | 'title' | 'entityName'>;
type ReminderPage = typeof reminderResponse._output & { receivedAt: number };
type Snapshot = { item: PersonalReminder; now: string };
export const ReminderRows = createContext<ReminderPage | undefined>(undefined);
export function ReminderAction({
  task,
  data: direct,
  compact = false,
}: {
  task: Task;
  data?: ReminderPage | undefined;
  compact?: boolean;
}) {
  const rows = useContext(ReminderRows);
  const data = compact ? rows : direct;
  const { apiClient, session, epochVersion } = useSession();
  const client = useQueryClient();
  const [editor, setEditor] = useState<Snapshot | null>(null);
  const [cancel, setCancel] = useState<PersonalReminder | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');
  const retry = useRef({ payload: '', key: '' });
  const item = data?.items.find((i) => i.taskId === task.id);
  if (!item || !data || !session) return null;
  const current = item.reminder;
  const prefix = protectedQueryKey(
    session.accountId,
    epochVersion,
    'tasks',
    'reminders',
  );
  function open() {
    setError('');
    setFeedback('');
    if (item && data) {
      // An idle tab can hold an old clock sample. This estimate is for preview only.
      const elapsed = performance.now() - data.receivedAt;
      setEditor({
        item,
        now: new Date(Date.parse(data.now) + elapsed).toISOString(),
      });
    }
  }
  async function save(
    snapshot: PersonalReminder,
    schedule?: typeof reminderSchedule._output,
  ) {
    if (busy || !session) return;
    const { taskId, relationshipId, reminder } = snapshot;
    const body = {
      taskId,
      relationshipId,
      ...(reminder
        ? { reminderId: reminder.id, version: reminder.version }
        : {}),
      ...(schedule ? { schedule } : {}),
    };
    const payload = JSON.stringify(body);
    if (retry.current.payload !== payload)
      retry.current = { payload, key: createIdempotencyKey() };
    setBusy(true);
    setError('');
    setFeedback('');
    try {
      await ensureCsrfToken(apiClient);
      const options = {
        idempotencyKey: retry.current.key,
        headers: { 'X-Reminder-Account': session.accountId },
        responseSchema: reminderResponse,
      };
      const result =
        reminder && schedule
          ? await apiClient.patch('/reminders', body, options)
          : await apiClient.post(
              schedule ? '/reminders' : '/reminders/cancel',
              body,
              options,
            );
      const next = result.data.items[0]?.reminder;
      retry.current = { payload: '', key: '' };
      setEditor(null);
      setCancel(null);
      setFeedback(
        next
          ? 'Scheduled for ' + formatTaskTimestamp(next.remindAt) + ' IST.'
          : 'No pending reminder.',
      );
    } catch (e) {
      setError(
        e instanceof ApiClientError
          ? e.message
          : 'Could not save the reminder. Check your connection and retry.',
      );
      if (
        e instanceof ApiClientError &&
        ['VERSION_CONFLICT', 'TASK_NOT_FOUND'].includes(e.code)
      )
        setEditor(null);
      setCancel(null);
    } finally {
      await client.invalidateQueries({ queryKey: prefix });
      setBusy(false);
    }
  }
  const stamp = current ? formatTaskTimestamp(current.remindAt) + ' IST' : '';
  return (
    <div className="flex flex-col items-start gap-1 text-xs">
      {current && !compact ? (
        <span className="font-medium">
          Personal Reminder · Only you
          <br />
          {stamp}
        </span>
      ) : null}
      <div className="flex flex-wrap gap-1">
        <Button
          variant="outline"
          size="sm"
          disabled={busy}
          onClick={open}
          aria-label={current ? 'Edit Reminder' : 'Set Reminder'}
          title={current ? 'Edit Reminder' : 'Set Reminder'}
        >
          {current ? (
            compact ? (
              <BellRing size={16} />
            ) : (
              <Pencil size={15} />
            )
          ) : (
            <BellPlus size={16} />
          )}
          {compact ? stamp : current ? 'Edit Reminder' : 'Set Reminder'}
        </Button>
        {current ? (
          <Button
            variant="ghost"
            size="sm"
            disabled={busy}
            title="Cancel Reminder"
            aria-label="Cancel Reminder"
            onClick={() => {
              setError('');
              setCancel(item);
            }}
          >
            <BellOff size={16} />
            {compact ? null : 'Cancel Reminder'}
          </Button>
        ) : null}
      </div>
      {feedback &&
      (!current
        ? !feedback.startsWith('Scheduled')
        : feedback.includes(stamp)) ? (
        <span role="status">{feedback}</span>
      ) : null}
      {!editor && error ? <span role="alert">{error}</span> : null}
      {editor ? (
        <ReminderEditor
          task={task}
          snapshot={editor}
          busy={busy}
          error={error}
          close={() => {
            setEditor(null);
            setError('');
          }}
          submit={(schedule) => void save(editor.item, schedule)}
        />
      ) : null}
      <ConfirmationDialog
        open={!!cancel}
        title="Cancel Reminder?"
        description={
          'Remove the pending reminder for ' +
          task.title +
          '? Notifications already sent will remain.'
        }
        confirmLabel="Cancel Reminder"
        cancelLabel="Keep Reminder"
        destructive
        loading={busy}
        onCancel={() => setCancel(null)}
        onConfirm={() => {
          if (cancel) void save(cancel);
        }}
      />
    </div>
  );
}

function ReminderEditor({
  task,
  snapshot,
  busy,
  error,
  close,
  submit,
}: {
  task: Task;
  snapshot: Snapshot;
  busy: boolean;
  error: string;
  close: () => void;
  submit: (s: typeof reminderSchedule._output) => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = ref.current;
    el?.showModal();
    return () => el?.close();
  }, []);
  const existing = snapshot.item.reminder;
  const [option, choose] = useState('M15');
  const [date, setDate] = useState('');
  const [time, setTime] = useState('');
  const parsed = reminderSchedule.safeParse(
    option === 'CUSTOM' ? { option, date, time } : { option },
  );
  const preview = parsed.success
    ? reminderTime(parsed.data, new Date(snapshot.now))
    : null;
  return (
    <dialog
      ref={ref}
      aria-label="Personal Reminder"
      onCancel={(event) => {
        event.preventDefault();
        if (!busy) close();
      }}
      className="fixed inset-0 m-auto max-h-[90dvh] w-[min(28rem,92vw)] overflow-y-auto rounded-xl bg-white p-6 text-left text-sm whitespace-normal text-slate-900 shadow-xl backdrop:bg-black/40"
    >
      <form
        className="flex flex-col gap-4"
        onSubmit={(e) => {
          e.preventDefault();
          if (parsed.success) submit(parsed.data);
        }}
      >
        <h2 className="text-xl font-semibold">
          {existing ? 'Edit Personal Reminder' : 'Set Personal Reminder'}
        </h2>
        <div className="break-words rounded-lg bg-slate-50 p-3">
          <strong>
            {displayIdentifier(task.taskId)} · {task.entityName}
          </strong>
          <br />
          {task.title}
          {existing ? (
            <p>
              Current reminder · {formatTaskTimestamp(existing.remindAt)} IST
            </p>
          ) : null}
        </div>
        <p>
          Only you will receive this reminder.
          <br />
          You will be notified through TaskFlow notifications.
        </p>
        <fieldset className="grid gap-1">
          <legend className="mb-1 font-semibold">Remind me</legend>
          {Object.entries(reminderOptions).map(([key, label]) => (
            <label
              key={key}
              className="flex min-h-9 cursor-pointer items-center gap-3 rounded-md px-2 has-checked:bg-rose-50"
            >
              <input
                type="radio"
                name="schedule"
                className="accent-[#760009]"
                checked={option === key}
                onChange={() => choose(key)}
              />
              {label}
            </label>
          ))}
        </fieldset>
        {option === 'CUSTOM' ? (
          <div className="grid gap-2 sm:grid-cols-2">
            <Input
              required
              label="Date"
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
            />
            <Input
              required
              label="Time (IST)"
              type="time"
              value={time}
              onChange={(e) => setTime(e.target.value)}
            />
          </div>
        ) : null}
        <p aria-live="polite">
          {preview
            ? 'Preview · ' + formatTaskTimestamp(preview.toISOString()) + ' IST'
            : 'Select both a date and time.'}
        </p>
        {error ? (
          <p role="alert" className="text-red-800">
            {error}
          </p>
        ) : null}
        <div className="flex justify-end gap-2">
          <Button
            type="button"
            variant="outline"
            disabled={busy}
            onClick={close}
          >
            Cancel
          </Button>
          <Button type="submit" loading={busy}>
            {existing ? 'Save Changes' : 'Set Reminder'}
          </Button>
        </div>
      </form>
    </dialog>
  );
}
