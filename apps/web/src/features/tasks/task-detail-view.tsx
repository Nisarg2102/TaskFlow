'use client';
import {
  Deadline,
  DeadlineFields,
  keepDeadline,
  selectedDeadline,
  useExpired,
} from './deadline';
import { ReminderAction, usePersonalReminders } from './personal-reminder';

import { displayIdentifier } from '../../lib/display-identifiers';

import { transferRoles, transferableStatus } from '@tasky/contracts';
import type {
  CompletionSubmissionItem,
  TaskDetail,
  TaskPriority,
} from '@tasky/contracts';
import { normalizeEntityName } from '@tasky/utils';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { ConfirmationDialog } from '../../components/dialogs/confirmation-dialog';
import { ErrorState } from '../../components/feedback/error-state';
import { LoadingState } from '../../components/feedback/loading-state';
import { SuccessFeedback } from '../../components/feedback/success-feedback';
import { PageHeader } from '../../components/layout/page-header';
import {
  Badge,
  TaskPriorityBadge,
  TaskStatusBadge,
} from '../../components/ui/badge';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { ApiClientError, createIdempotencyKey } from '../../lib/api/api-client';
import { protectedQueryKey } from '../../lib/protected-cache';
import { useSession } from '../../providers/session-provider';
import { PrivateQueriesPanel } from '../queries/private-queries-panel';
import {
  formatParticipantLabel,
  formatTaskCalendarDate,
  formatTaskTimestamp,
  invalidateTaskCaches,
} from './task-helpers';
import {
  acceptCompletion,
  deleteTask,
  fetchCompletionHistory,
  fetchReassignmentCandidates,
  fetchRecoveryCandidates,
  fetchTaskDetail,
  fetchTransferCandidates,
  transferTask,
  openTask,
  reassignTask,
  recoverTask,
  rejectCompletion,
  submitCompletion,
  updateTask,
} from './tasks.api';

export function TaskDetailView({ taskId }: { readonly taskId: string }) {
  const { apiClient, session, epochVersion } = useSession();
  const queryClient = useQueryClient();
  const router = useRouter();
  const accountId = session?.accountId ?? 'anonymous';

  const completionRemarksId = useId();
  const rejectInstructionsId = useId();
  const reassignSelectId = useId();
  const recoverSelectId = useId();
  const editDescriptionId = useId();

  const [feedback, setFeedback] = useState<{
    taskId: string;
    version: number;
    message: string;
  } | null>(null);
  const [actionError, setActionError] = useState<{
    message: string;
    requestId?: string;
  } | null>(null);

  const [editDue, setEditDue] = useState(keepDeadline);
  const [editVersion, setEditVersion] = useState(0);
  const [assignVersion, setAssignVersion] = useState(0);
  const [assignDue, setAssignDue] = useState(keepDeadline);
  const [rejectDue, setRejectDue] = useState(keepDeadline);
  const [editOpen, setEditOpen] = useState(false);
  const [editTitle, setEditTitle] = useState('');
  const [editEntityName, setEditEntityName] = useState('');
  const [editTaskDate, setEditTaskDate] = useState('');
  const [editDescription, setEditDescription] = useState('');
  const [editPriority, setEditPriority] = useState<TaskPriority>('NORMAL');

  const [transferOpen, setTransferOpen] = useState(false);
  const [transferConfirmed, setTransferConfirmed] = useState(false);
  const [transferEmployeeId, setTransferEmployeeId] = useState('');
  const transferKeyRef = useRef(createIdempotencyKey());
  const [transferSearch, setTransferSearch] = useState('');
  const transferSelectId = useId();

  const [reassignOpen, setReassignOpen] = useState(false);
  const [replacementEmployeeId, setReplacementEmployeeId] = useState('');

  const [recoverOpen, setRecoverOpen] = useState(false);
  const [recoveryAssigneeId, setRecoveryAssigneeId] = useState('');

  const [completionRemarks, setCompletionRemarks] = useState('');
  const [rejectInstructions, setRejectInstructions] = useState('');
  const [acceptConfirmSubmission, setAcceptConfirmSubmission] =
    useState<CompletionSubmissionItem | null>(null);
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);

  const reassignKeyRef = useRef<string>(createIdempotencyKey());
  const recoverKeyRef = useRef<string>(createIdempotencyKey());
  const submitCompletionKeyRef = useRef<string>(createIdempotencyKey());
  const verifyKeyRef = useRef<string>(createIdempotencyKey());
  const deleteKeyRef = useRef<string>(createIdempotencyKey());

  const detailQuery = useQuery({
    queryKey: protectedQueryKey(accountId, epochVersion, 'task', taskId),
    queryFn: () => fetchTaskDetail(apiClient, taskId),
    enabled: Boolean(session),
  });

  const completionsQuery = useQuery({
    queryKey: protectedQueryKey(
      accountId,
      epochVersion,
      'task',
      taskId,
      'completions',
    ),
    queryFn: () => fetchCompletionHistory(apiClient, taskId),
    enabled: Boolean(session && detailQuery.data),
  });

  const reassignCandidatesQuery = useQuery({
    queryKey: protectedQueryKey(
      accountId,
      epochVersion,
      'task',
      taskId,
      'reassignment-candidates',
    ),
    queryFn: () =>
      fetchReassignmentCandidates(apiClient, taskId, { pageSize: 100 }),
    enabled: Boolean(session && reassignOpen),
  });

  const { data: reminders, notice } = usePersonalReminders(
    detailQuery.data?.currentAssignee?.id === accountId && detailQuery.data
      ? [detailQuery.data]
      : [],
  );
  const canTransfer = Boolean(
    session &&
    transferRoles(session.role).length &&
    detailQuery.data?.currentAssignee?.id === accountId &&
    transferableStatus(detailQuery.data.status),
  );
  const transferCandidatesQuery = useQuery({
    queryKey: protectedQueryKey(
      accountId,
      epochVersion,
      'task',
      taskId,
      'transfer-candidates',
    ),
    queryFn: () => fetchTransferCandidates(apiClient, taskId),
    enabled: canTransfer && transferOpen,
  });

  const recoveryCandidatesQuery = useQuery({
    queryKey: protectedQueryKey(
      accountId,
      epochVersion,
      'task',
      taskId,
      'recovery-candidates',
    ),
    queryFn: () =>
      fetchRecoveryCandidates(apiClient, taskId, { pageSize: 100 }),
    enabled: Boolean(session && recoverOpen),
  });

  const recipients = (transferCandidatesQuery.data?.items ?? []).filter(
    (person) =>
      [person.fullName, person.email, person.role].some((value) =>
        value.toLowerCase().includes(transferSearch.trim().toLowerCase()),
      ),
  );
  const selectedRecipient = recipients.find(
    (person) => person.id === transferEmployeeId,
  );
  useEffect(() => {
    if (!canTransfer || !transferOpen) {
      setTransferOpen(false);
      setTransferConfirmed(false);
      setTransferEmployeeId('');
      setTransferSearch('');
    }
  }, [canTransfer, transferOpen, taskId]);

  const task: TaskDetail | undefined = detailQuery.data;
  const expired = useExpired(task?.deadlineAt);
  const needsReplacement =
    expired || !!actionError?.message.includes('Deadline passed');

  useEffect(() => {
    if (task && !editOpen) {
      setEditTitle(task.title);
      setEditEntityName(task.entityName);
      setEditTaskDate(task.taskDate);
      setEditDescription(task.description);
      setEditPriority(task.priority);
    }
  }, [task, editOpen]);

  const normalizedEditEntityPreview = useMemo(() => {
    try {
      return editEntityName.trim() ? normalizeEntityName(editEntityName) : '';
    } catch {
      return editEntityName.trim().toUpperCase();
    }
  }, [editEntityName]);

  const refreshTaskAndHistory = async (
    successText: string | null,
    previousVersion: number,
  ) => {
    setActionError(null);
    setFeedback(
      successText
        ? { taskId, version: previousVersion + 1, message: successText }
        : null,
    );
    await invalidateTaskCaches(queryClient, accountId, epochVersion, taskId);
    await completionsQuery.refetch();
  };

  const handleMutationError = (error: unknown, fallback: string) => {
    setFeedback(null);
    if (error instanceof ApiClientError) {
      setActionError({ message: error.message, requestId: error.requestId });
    } else {
      setActionError({ message: fallback });
    }
  };

  const openMutation = useMutation({
    mutationFn: (current: TaskDetail) =>
      openTask(apiClient, current.id, {
        expectedVersion: Number(current.version),
      }),
    onSuccess: (_, current) =>
      void refreshTaskAndHistory(
        'Task transitioned cleanly into In Progress.',
        Number(current.version),
      ),
    onError: (err) => handleMutationError(err, 'Unable to open task.'),
  });

  const updateMutation = useMutation({
    mutationFn: (current: TaskDetail) =>
      updateTask(apiClient, current.id, {
        title: editTitle,
        entityName: editEntityName,
        taskDate: editTaskDate,
        description: editDescription,
        priority: editPriority,
        deadlineAt: selectedDeadline(editDue),
        expectedVersion: editVersion,
      }),
    onSuccess: (_, current) => {
      setEditOpen(false);
      void refreshTaskAndHistory(
        'Task details saved.',
        Number(current.version),
      );
    },
    onError: (err) => handleMutationError(err, 'Unable to update task.'),
  });

  const reassignMutation = useMutation({
    mutationFn: (current: TaskDetail) =>
      reassignTask(
        apiClient,
        current.id,
        {
          replacementEmployeeId,
          deadlineAt: selectedDeadline(assignDue) ?? undefined,
          expectedVersion: assignVersion,
        },
        reassignKeyRef.current,
      ),
    onSuccess: (_, current) => {
      reassignKeyRef.current = createIdempotencyKey();
      setReassignOpen(false);
      setReplacementEmployeeId('');
      void refreshTaskAndHistory(
        'Task reassigned cleanly with historical assignment records preserved.',
        Number(current.version),
      );
    },
    onError: (err) => handleMutationError(err, 'Unable to reassign task.'),
  });

  const transferMutation = useMutation({
    mutationFn: (current: TaskDetail) =>
      transferTask(
        apiClient,
        current.id,
        {
          replacementEmployeeId: transferEmployeeId,
          expectedVersion: Number(current.version),
        },
        transferKeyRef.current,
      ),
    onSuccess: async () => {
      transferKeyRef.current = createIdempotencyKey();
      setTransferOpen(false);
      setTransferConfirmed(false);
      await invalidateTaskCaches(queryClient, accountId, epochVersion, taskId);
      sessionStorage.setItem('taskflow-transfer-success', '1');
      router.push('/my-tasks');
    },
    onError: (error) => {
      setTransferConfirmed(false);
      handleMutationError(error, 'Unable to transfer task.');
    },
  });

  const recoverMutation = useMutation({
    mutationFn: (current: TaskDetail) =>
      recoverTask(
        apiClient,
        current.id,
        {
          assigneeId: recoveryAssigneeId,
          expectedVersion: Number(current.version),
        },
        recoverKeyRef.current,
      ),
    onSuccess: (_, current) => {
      recoverKeyRef.current = createIdempotencyKey();
      setRecoverOpen(false);
      setRecoveryAssigneeId('');
      void refreshTaskAndHistory(
        'Unassigned task recovered to selected assignee.',
        Number(current.version),
      );
    },
    onError: (err) =>
      handleMutationError(err, 'Unable to recover unassigned task.'),
  });

  const submitCompletionMutation = useMutation({
    mutationFn: (current: TaskDetail) =>
      submitCompletion(
        apiClient,
        current.id,
        {
          remarks: completionRemarks,
          expectedVersion: Number(current.version),
        },
        submitCompletionKeyRef.current,
      ),
    onSuccess: (_, current) => {
      submitCompletionKeyRef.current = createIdempotencyKey();
      setCompletionRemarks('');
      void refreshTaskAndHistory(
        'Completion submitted cleanly and awaiting verification.',
        Number(current.version),
      );
    },
    onError: (err) => handleMutationError(err, 'Unable to submit completion.'),
  });

  const acceptMutation = useMutation({
    mutationFn: (params: {
      readonly current: TaskDetail;
      readonly submission: CompletionSubmissionItem;
    }) =>
      acceptCompletion(
        apiClient,
        params.current.id,
        params.submission.id,
        {
          expectedTaskVersion: Number(params.current.version),
          expectedSubmissionVersion: Number(params.submission.version),
        },
        verifyKeyRef.current,
      ),
    onSuccess: (_, { current }) => {
      verifyKeyRef.current = createIdempotencyKey();
      setAcceptConfirmSubmission(null);
      void refreshTaskAndHistory(null, Number(current.version));
    },
    onError: (err) => {
      setAcceptConfirmSubmission(null);
      handleMutationError(err, 'Unable to accept completion.');
    },
  });

  const rejectMutation = useMutation({
    mutationFn: (params: {
      readonly current: TaskDetail;
      readonly submission: CompletionSubmissionItem;
    }) =>
      rejectCompletion(
        apiClient,
        params.current.id,
        params.submission.id,
        {
          instructions: rejectInstructions,
          deadlineAt: needsReplacement
            ? (selectedDeadline(rejectDue) ?? undefined)
            : undefined,
          expectedTaskVersion: Number(params.current.version),
          expectedSubmissionVersion: Number(params.submission.version),
        },
        verifyKeyRef.current,
      ),
    onSuccess: (_, { current }) => {
      verifyKeyRef.current = createIdempotencyKey();
      setRejectDue(keepDeadline);
      setRejectInstructions('');
      void refreshTaskAndHistory(
        'Completion rejected and task reopened with instructions.',
        Number(current.version),
      );
    },
    onError: (err) => handleMutationError(err, 'Unable to reject completion.'),
  });

  const deleteMutation = useMutation({
    mutationFn: (current: TaskDetail) =>
      deleteTask(
        apiClient,
        current.id,
        Number(current.version),
        deleteKeyRef.current,
      ),
    onSuccess: async () => {
      deleteKeyRef.current = createIdempotencyKey();
      setDeleteConfirmOpen(false);
      await invalidateTaskCaches(queryClient, accountId, epochVersion);
      router.push('/task-log');
    },
    onError: (err) => {
      setDeleteConfirmOpen(false);
      handleMutationError(err, 'Unable to delete task.');
    },
  });

  if (detailQuery.isLoading) {
    return <LoadingState label="Loading task details…" />;
  }

  if (detailQuery.error || !task) {
    return (
      <div className="flex flex-col gap-4">
        <PageHeader
          title="Task Detail"
          actions={
            <Link
              href="/task-log"
              className="inline-flex min-h-[36px] items-center rounded-[4px] border border-[#cbd5e1] bg-white px-3 py-1.5 text-sm font-medium text-[#1a1c1e] hover:bg-slate-50"
            >
              Back to Task Log
            </Link>
          }
        />
        <ErrorState
          title="Task unavailable"
          message={
            detailQuery.error instanceof ApiClientError
              ? detailQuery.error.message
              : 'The requested task could not be found or is outside your authorization scope.'
          }
          requestId={
            detailQuery.error instanceof ApiClientError
              ? detailQuery.error.requestId
              : undefined
          }
        />
      </div>
    );
  }

  const completions = completionsQuery.data?.items ?? [];
  const pendingSubmission =
    completions.find((item) => item.status === 'PENDING') ?? null;

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title={task.entityName}
        description={`${displayIdentifier(task.taskId)} · ${task.title}`}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <TaskPriorityBadge priority={task.priority} />
            <TaskStatusBadge status={task.status} />
            <Link
              href="/task-log"
              className="inline-flex min-h-[36px] items-center rounded-[4px] border border-[#cbd5e1] bg-white px-3 py-1.5 text-sm font-medium text-[#1a1c1e] hover:bg-slate-50"
            >
              Back to Task Log
            </Link>
          </div>
        }
      />

      <SuccessFeedback
        message={
          feedback?.taskId === taskId &&
          feedback.version === Number(task.version)
            ? feedback.message
            : null
        }
      />

      {actionError ? (
        <ErrorState
          title="Action could not be completed"
          message={actionError.message}
          requestId={actionError.requestId}
        />
      ) : null}

      {task.status === 'COMPLETED' ? (
        <section
          role="status"
          aria-label="Permanent Completed Record"
          className="rounded-[4px] border border-green-300 bg-green-50 p-4 text-sm text-[#15803d]"
        >
          <strong>Completed & Immutable:</strong> Accepted on{' '}
          {task.completedAt
            ? formatTaskTimestamp(task.completedAt)
            : 'recorded timestamp'}
          . Completed tasks cannot be edited, reopened, reassigned, or deleted.
        </section>
      ) : null}

      {task.isUnassigned ? (
        <section
          aria-label="Unassigned Recovery Notice"
          className="rounded-[4px] border border-amber-300 bg-amber-50 p-4 text-sm text-[#a16207]"
        >
          <strong>Unassigned Task:</strong> This task currently has no active
          assignee and requires recovery before execution can continue.
        </section>
      ) : null}

      {task.status === 'REOPENED' && task.availableActions.open ? (
        <section
          aria-label="Reopened Task Instructions"
          className="flex flex-wrap items-center justify-between gap-3 rounded-[4px] border border-amber-300 bg-amber-50 p-4 text-sm text-[#a16207]"
        >
          <span>
            This task was <strong>Reopened</strong>. Select{' '}
            <strong>Open Task</strong> to move it to{' '}
            <strong>In Progress</strong> before resubmitting completion.
          </span>
          <Button
            variant="primary"
            size="sm"
            loading={openMutation.isPending}
            onClick={() => openMutation.mutate(task)}
          >
            Open Task
          </Button>
        </section>
      ) : null}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="flex flex-col gap-6 lg:col-span-8">
          <section
            aria-label="Task Description"
            className="rounded-[4px] border border-[#e2e2e2] bg-white p-5"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#e2e2e2] pb-3">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-[#64748b]">
                  Entity Name
                </p>
                <h2 className="text-lg font-semibold text-[#1a1c1e]">
                  {task.entityName}
                </h2>
                <p className="text-sm font-medium text-[#1a1c1e]">
                  {task.title}
                </p>
              </div>
              {task.availableActions.edit ? (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setEditDue(keepDeadline);
                    setEditVersion(Number(task.version));
                    setEditOpen((prev) => !prev);
                  }}
                >
                  {editOpen ? 'Cancel Edit' : 'Edit Task'}
                </Button>
              ) : null}
            </div>

            {editOpen ? (
              <form
                onSubmit={(event) => {
                  event.preventDefault();
                  if (
                    selectedDeadline(editDue) === '' ||
                    (editDue.mode === 'remove' &&
                      !window.confirm('Remove the task deadline?'))
                  )
                    return;
                  updateMutation.mutate(task);
                }}
                className="mt-4 flex flex-col gap-4"
              >
                <DeadlineFields
                  kind="edit"
                  value={editDue}
                  set={setEditDue}
                  task={task}
                />
                <Input
                  label="Task Title"
                  required
                  value={editTitle}
                  onChange={(event) => setEditTitle(event.target.value)}
                />
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  <Input
                    label="Entity Name"
                    required
                    hint={`Normalized Entity Name: ${normalizedEditEntityPreview}`}
                    value={editEntityName}
                    onChange={(event) => setEditEntityName(event.target.value)}
                  />
                  <Input
                    label="Task Date"
                    type="date"
                    required
                    value={editTaskDate}
                    onChange={(event) => setEditTaskDate(event.target.value)}
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <label
                    htmlFor={editDescriptionId}
                    className="text-sm font-medium text-[#1a1c1e]"
                  >
                    Task Description
                  </label>
                  <textarea
                    id={editDescriptionId}
                    rows={4}
                    required
                    value={editDescription}
                    onChange={(event) => setEditDescription(event.target.value)}
                    className="w-full rounded-[4px] border border-[#e2e2e2] bg-white px-3 py-2 text-sm text-[#1a1c1e]"
                  />
                </div>
                <div className="flex items-center justify-between gap-3">
                  <select
                    aria-label="Edit Priority"
                    value={editPriority}
                    onChange={(event) =>
                      setEditPriority(event.target.value as TaskPriority)
                    }
                    className="min-h-[38px] rounded-[4px] border border-[#e2e2e2] bg-white px-3 py-1.5 text-sm text-[#1a1c1e]"
                  >
                    <option value="NORMAL">Normal</option>
                    <option value="URGENT">Urgent</option>
                  </select>
                  <Button
                    type="submit"
                    variant="primary"
                    size="sm"
                    loading={updateMutation.isPending}
                  >
                    Save Changes
                  </Button>
                </div>
              </form>
            ) : (
              <p className="mt-4 whitespace-pre-wrap text-sm leading-6 text-[#1a1c1e]">
                {task.description}
              </p>
            )}
          </section>

          {task.availableActions.verifyCompletion && pendingSubmission ? (
            <section
              aria-label="Pending Completion Verification"
              className="flex flex-col gap-4 rounded-[4px] border border-purple-200 bg-purple-50/40 p-5"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-base font-semibold text-[#1a1c1e]">
                  Completion Submission Pending Verification
                </h2>
                <Badge variant="review">Pending Review</Badge>
              </div>
              <div className="rounded-[4px] border border-[#e2e2e2] bg-white p-4">
                <p className="text-xs text-[#64748b]">
                  Submitted by{' '}
                  {formatParticipantLabel(pendingSubmission.submittedBy)} ·{' '}
                  {formatTaskTimestamp(pendingSubmission.submittedAt)}
                  {pendingSubmission.deadlineAtSubmission &&
                    ' · ' +
                      pendingSubmission.deadlineTimeliness?.replace('_', ' ')}
                </p>
                <p className="mt-2 whitespace-pre-wrap text-sm text-[#1a1c1e]">
                  {pendingSubmission.remarks}
                </p>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3">
                <Button
                  variant="primary"
                  size="sm"
                  loading={acceptMutation.isPending}
                  onClick={() => setAcceptConfirmSubmission(pendingSubmission)}
                >
                  Accept Completion
                </Button>
              </div>

              <form
                onSubmit={(event) => {
                  event.preventDefault();
                  if (
                    rejectInstructions.trim() &&
                    (!needsReplacement || selectedDeadline(rejectDue))
                  ) {
                    rejectMutation.mutate({
                      current: task,
                      submission: pendingSubmission,
                    });
                  }
                }}
                className="flex flex-col gap-2 border-t border-purple-200 pt-3"
              >
                {needsReplacement && (
                  <DeadlineFields
                    kind="reject"
                    value={rejectDue}
                    set={setRejectDue}
                    task={task}
                  />
                )}
                <label
                  htmlFor={rejectInstructionsId}
                  className="text-xs font-medium text-[#1a1c1e]"
                >
                  Reject & Reopen with Mandatory Instructions
                </label>
                <textarea
                  id={rejectInstructionsId}
                  rows={2}
                  value={rejectInstructions}
                  onChange={(event) =>
                    setRejectInstructions(event.target.value)
                  }
                  placeholder="Specify clear corrective instructions before reopening…"
                  className="w-full rounded-[4px] border border-[#e2e2e2] bg-white px-3 py-2 text-sm text-[#1a1c1e]"
                />
                <div className="flex justify-end">
                  <Button
                    type="submit"
                    variant="danger"
                    size="sm"
                    loading={rejectMutation.isPending}
                    disabled={
                      !rejectInstructions.trim() ||
                      (needsReplacement && !selectedDeadline(rejectDue))
                    }
                  >
                    Reject & Reopen
                  </Button>
                </div>
              </form>
            </section>
          ) : null}

          {task.availableActions.submitCompletion ? (
            <section
              aria-label="Submit Completion"
              className="rounded-[4px] border border-[#e2e2e2] bg-white p-5"
            >
              <h2 className="text-base font-semibold text-[#1a1c1e]">
                Submit Completion
              </h2>
              <form
                onSubmit={(event) => {
                  event.preventDefault();
                  if (completionRemarks.trim()) {
                    submitCompletionMutation.mutate(task);
                  }
                }}
                className="mt-3 flex flex-col gap-3"
              >
                <label
                  htmlFor={completionRemarksId}
                  className="text-sm font-medium text-[#1a1c1e]"
                >
                  Completion Remarks
                  <span aria-hidden="true" className="ml-0.5 text-[#760009]">
                    *
                  </span>
                </label>
                <textarea
                  id={completionRemarksId}
                  rows={3}
                  required
                  value={completionRemarks}
                  onChange={(event) => setCompletionRemarks(event.target.value)}
                  placeholder="Summarize finished deliverables and verification details…"
                  className="w-full rounded-[4px] border border-[#e2e2e2] bg-white px-3 py-2 text-sm text-[#1a1c1e]"
                />
                <div className="flex justify-end">
                  <Button
                    type="submit"
                    variant="primary"
                    loading={submitCompletionMutation.isPending}
                    disabled={!completionRemarks.trim()}
                  >
                    Submit for Verification
                  </Button>
                </div>
              </form>
            </section>
          ) : null}

          <PrivateQueriesPanel task={task} />

          <section
            aria-label="Completion History"
            className="rounded-[4px] border border-[#e2e2e2] bg-white p-5"
          >
            <h2 className="text-base font-semibold text-[#1a1c1e]">
              Completion Submission History
            </h2>
            {completionsQuery.isLoading ? (
              <LoadingState label="Loading completion history…" />
            ) : completions.length === 0 ? (
              <p className="mt-2 text-sm text-[#64748b]">
                No completion submissions recorded yet.
              </p>
            ) : (
              <ul className="mt-3 flex flex-col gap-3">
                {completions.map((sub) => (
                  <li
                    key={sub.id}
                    className="rounded-[4px] border border-[#e2e2e2] bg-[#f9f9f9] p-3"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className="font-semibold text-[#1a1c1e]">
                        {formatParticipantLabel(sub.submittedBy)}
                      </span>
                      <div className="flex items-center gap-2">
                        <Badge
                          variant={
                            sub.status === 'ACCEPTED'
                              ? 'success'
                              : sub.status === 'REJECTED'
                                ? 'danger'
                                : sub.status === 'PENDING'
                                  ? 'review'
                                  : 'neutral'
                          }
                        >
                          {sub.status}
                        </Badge>
                        <div className="text-[#64748b]">
                          {formatTaskTimestamp(sub.submittedAt)}
                          {sub.deadlineAtSubmission && (
                            <>
                              {' '}
                              · {sub.deadlineTimeliness?.replace(
                                '_',
                                ' ',
                              )} ·{' '}
                              <Deadline
                                task={{
                                  ...task,
                                  deadlineAt: sub.deadlineAtSubmission,
                                  deadlineCondition: null,
                                }}
                              />
                            </>
                          )}
                        </div>
                      </div>
                    </div>
                    <p className="mt-2 whitespace-pre-wrap text-sm text-[#1a1c1e]">
                      {sub.remarks}
                    </p>
                    {sub.reviewedBy && sub.reviewedAt ? (
                      <p className="mt-2 text-xs text-[#64748b]">
                        Reviewed by {formatParticipantLabel(sub.reviewedBy)} on{' '}
                        {formatTaskTimestamp(sub.reviewedAt)}
                      </p>
                    ) : null}
                    {sub.rejectionInstructions ? (
                      <p className="mt-1 rounded-[4px] border border-red-200 bg-red-50 px-2.5 py-1.5 text-xs text-red-800">
                        Rejection instructions: {sub.rejectionInstructions}
                      </p>
                    ) : null}
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        <aside className="flex flex-col gap-5 lg:col-span-4">
          <section
            aria-label="Task Properties and Actions"
            className="flex flex-col gap-4 rounded-[4px] border border-[#e2e2e2] bg-white p-5"
          >
            <h2 className="border-b border-[#e2e2e2] pb-2 text-base font-semibold text-[#1a1c1e]">
              Properties & Actions
            </h2>

            <dl className="flex flex-col gap-2.5 text-sm">
              <div className="flex justify-between gap-2">
                <dt className="text-[#64748b]">Task ID</dt>
                <dd className="whitespace-nowrap text-xs text-[#1a1c1e]">
                  {displayIdentifier(task.taskId)}
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-[#64748b]">Deadline</dt>
                <dd className="text-right">
                  <Deadline
                    task={
                      expired && task.deadlineCondition
                        ? { ...task, deadlineCondition: 'Overdue' }
                        : task
                    }
                    detail
                  />
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-[#64748b]">Task Date</dt>
                <dd className="tabular-nums text-[#1a1c1e]">
                  {formatTaskCalendarDate(task.taskDate)}
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-[#64748b]">Current Assigner</dt>
                <dd className="text-right text-[#1a1c1e]">
                  {formatParticipantLabel(task.currentAssigner)}
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-[#64748b]">Assigned To</dt>
                <dd className="text-right text-[#1a1c1e]">
                  {formatParticipantLabel(task.currentAssignee)}
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-[#64748b]">Last Modified</dt>
                <dd className="tabular-nums text-xs text-[#1a1c1e]">
                  {formatTaskTimestamp(task.lastModifiedAt)}
                </dd>
              </div>
              {task.historicalCompletion ? (
                <>
                  <div className="flex justify-between gap-2 border-t border-[#e2e2e2] pt-2">
                    <dt className="text-[#64748b]">Original Creator</dt>
                    <dd className="text-right text-xs text-[#1a1c1e]">
                      {formatParticipantLabel(
                        task.historicalCompletion.originalCreator,
                      )}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-[#64748b]">Completed By</dt>
                    <dd className="text-right text-xs text-[#1a1c1e]">
                      {formatParticipantLabel(
                        task.historicalCompletion.completedEmployee,
                      )}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-[#64748b]">Accepted By</dt>
                    <dd className="text-right text-xs text-[#1a1c1e]">
                      {formatParticipantLabel(
                        task.historicalCompletion.reviewer,
                      )}
                    </dd>
                  </div>
                </>
              ) : null}
            </dl>

            <div className="flex flex-col gap-2 border-t border-[#e2e2e2] pt-3">
              {task.availableActions.open && task.status === 'ASSIGNED' ? (
                <Button
                  variant="primary"
                  loading={openMutation.isPending}
                  onClick={() => openMutation.mutate(task)}
                >
                  Open Task
                </Button>
              ) : null}

              {notice}
              <ReminderAction task={task} data={reminders} />
              {canTransfer ? (
                <Button
                  variant="outline"
                  onClick={() => setTransferOpen((open) => !open)}
                >
                  {transferOpen ? 'Close Transfer' : 'Transfer Task'}
                </Button>
              ) : null}

              {task.availableActions.reassign ? (
                <Button
                  variant="outline"
                  onClick={() => {
                    setAssignDue(keepDeadline);
                    setAssignVersion(Number(task.version));
                    setReassignOpen((prev) => !prev);
                    setRecoverOpen(false);
                  }}
                >
                  {reassignOpen ? 'Close Reassign' : 'Reassign Task'}
                </Button>
              ) : null}

              {task.availableActions.recover ? (
                <Button
                  variant="secondary"
                  onClick={() => {
                    setRecoverOpen((prev) => !prev);
                    setReassignOpen(false);
                  }}
                >
                  {recoverOpen ? 'Close Recovery' : 'Recover Unassigned Task'}
                </Button>
              ) : null}

              {task.availableActions.delete ? (
                <Button
                  variant="danger"
                  onClick={() => setDeleteConfirmOpen(true)}
                >
                  Delete Task
                </Button>
              ) : null}
            </div>

            {reassignOpen ? (
              <form
                onSubmit={(event) => {
                  event.preventDefault();
                  if (
                    replacementEmployeeId &&
                    selectedDeadline(assignDue) !== ''
                  ) {
                    reassignMutation.mutate(task);
                  }
                }}
                className="flex flex-col gap-2 rounded-[4px] border border-[#e2e2e2] bg-[#f9f9f9] p-3"
              >
                <DeadlineFields
                  kind="reassign"
                  value={assignDue}
                  set={setAssignDue}
                  task={task}
                />
                <label
                  htmlFor={reassignSelectId}
                  className="text-xs font-medium text-[#1a1c1e]"
                >
                  Replacement Employee
                </label>
                <select
                  id={reassignSelectId}
                  value={replacementEmployeeId}
                  onChange={(event) =>
                    setReplacementEmployeeId(event.target.value)
                  }
                  className="min-h-[38px] rounded-[4px] border border-[#e2e2e2] bg-white px-2.5 py-1.5 text-sm text-[#1a1c1e]"
                >
                  <option value="">
                    {reassignCandidatesQuery.isLoading
                      ? 'Loading candidates…'
                      : 'Select replacement employee'}
                  </option>
                  {(reassignCandidatesQuery.data?.items ?? []).map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.fullName} ({c.role})
                    </option>
                  ))}
                </select>
                <Button
                  type="submit"
                  variant="primary"
                  size="sm"
                  loading={reassignMutation.isPending}
                  disabled={!replacementEmployeeId}
                >
                  Confirm Reassignment
                </Button>
              </form>
            ) : null}

            {recoverOpen ? (
              <form
                onSubmit={(event) => {
                  event.preventDefault();
                  if (recoveryAssigneeId) {
                    recoverMutation.mutate(task);
                  }
                }}
                className="flex flex-col gap-2 rounded-[4px] border border-[#e2e2e2] bg-[#f9f9f9] p-3"
              >
                <label
                  htmlFor={recoverSelectId}
                  className="text-xs font-medium text-[#1a1c1e]"
                >
                  Recovery Assignee
                </label>
                <select
                  id={recoverSelectId}
                  value={recoveryAssigneeId}
                  onChange={(event) =>
                    setRecoveryAssigneeId(event.target.value)
                  }
                  className="min-h-[38px] rounded-[4px] border border-[#e2e2e2] bg-white px-2.5 py-1.5 text-sm text-[#1a1c1e]"
                >
                  <option value="">
                    {recoveryCandidatesQuery.isLoading
                      ? 'Loading candidates…'
                      : 'Select active employee'}
                  </option>
                  {(recoveryCandidatesQuery.data?.items ?? []).map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.fullName} ({c.role})
                    </option>
                  ))}
                </select>
                <Button
                  type="submit"
                  variant="secondary"
                  size="sm"
                  loading={recoverMutation.isPending}
                  disabled={!recoveryAssigneeId}
                >
                  Assign Recovered Task
                </Button>
              </form>
            ) : null}
          </section>

          {canTransfer && transferOpen ? (
            <section
              className="flex flex-col gap-3 rounded-[4px] border border-[#e2e2e2] bg-white p-5"
              aria-label="Transfer Task"
            >
              <div>
                Current Deadline
                <Deadline task={task} />
                {task.deadlineAt && (
                  <p className="text-xs">
                    The existing deadline will remain unchanged after transfer.
                  </p>
                )}
              </div>
              <Input
                label="Search employees"
                type="search"
                placeholder="Name, email or role"
                value={transferSearch}
                onChange={(event) => {
                  setTransferSearch(event.target.value);
                  setTransferEmployeeId('');
                }}
              />
              <label
                htmlFor={transferSelectId}
                className="text-sm font-semibold"
              >
                Transfer to
              </label>
              <select
                id={transferSelectId}
                value={selectedRecipient?.id ?? ''}
                onChange={(event) => setTransferEmployeeId(event.target.value)}
                className="min-h-[38px] rounded-[4px] border border-[#e2e2e2] bg-white px-2.5 py-1.5 text-sm"
              >
                <option value="">
                  {recipients.length
                    ? 'Select an employee'
                    : 'No matching employees'}
                </option>
                {recipients.map((employee) => (
                  <option key={employee.id} value={employee.id}>
                    {employee.fullName} (
                    {employee.role === 'HEAD'
                      ? 'HOD (Head)'
                      : employee.role === 'MEMBER'
                        ? 'Member'
                        : employee.role}
                    )
                  </option>
                ))}
              </select>
              {transferCandidatesQuery.isLoading ? (
                <LoadingState label="Loading eligible employees…" />
              ) : null}
              {transferCandidatesQuery.isError ? (
                <ErrorState
                  message="Could not load eligible employees."
                  onRetry={() => void transferCandidatesQuery.refetch()}
                />
              ) : null}
              <Button
                disabled={
                  !selectedRecipient ||
                  transferCandidatesQuery.isFetching ||
                  transferCandidatesQuery.isError
                }
                onClick={() => setTransferConfirmed(true)}
              >
                Continue
              </Button>
            </section>
          ) : null}

          <section
            aria-label="Assignment and Transfer History"
            className="flex flex-col gap-3 rounded-[4px] border border-[#e2e2e2] bg-white p-5"
          >
            <h2 className="border-b border-[#e2e2e2] pb-2 text-base font-semibold text-[#1a1c1e]">
              Assignment &amp; Transfer History
            </h2>
            <p className="text-xs text-[#64748b]">
              Current Assignee:{' '}
              {task.currentAssignee
                ? formatParticipantLabel(task.currentAssignee)
                : 'Unassigned'}{' '}
              · Total Transfers:{' '}
              {
                task.reassignmentHistory.filter(
                  (entry) => entry.source === 'MEMBER_TRANSFER',
                ).length
              }
            </p>
            <ul className="flex flex-col gap-2">
              {[
                ...task.assignmentRelationships
                  .filter((rel) =>
                    [
                      'INITIAL_ASSIGNMENT',
                      'ASSIGNER_TRANSFER',
                      'UNASSIGNED_RECOVERY',
                    ].includes(rel.creationSource),
                  )
                  .map((rel) => ({
                    id: rel.id,
                    at: rel.createdAt,
                    title:
                      rel.creationSource === 'INITIAL_ASSIGNMENT'
                        ? 'Initial Assignment'
                        : rel.creationSource === 'ASSIGNER_TRANSFER'
                          ? 'Management ownership changed'
                          : 'Assignment recovered',
                    description: `${rel.assignerName} (${rel.assignerRole}) → ${rel.employeeName} (${rel.employeeRole})`,
                    actor: '',
                  })),
                ...task.reassignmentHistory.map((entry) => ({
                  id: entry.id,
                  at: entry.createdAt,
                  title:
                    entry.source === 'MEMBER_TRANSFER'
                      ? 'Transfer'
                      : 'Reassignment',
                  description: `${entry.previousEmployeeName}${entry.previousRole ? ` (${entry.previousRole})` : ''} → ${entry.replacementEmployeeName}${entry.replacementRole ? ` (${entry.replacementRole})` : ''}`,
                  actor: entry.actorName
                    ? `Transferred by ${entry.actorName} (${entry.actorRole})`
                    : '',
                })),
              ]
                .sort(
                  (a, b) =>
                    a.at.localeCompare(b.at) || a.id.localeCompare(b.id),
                )
                .map((entry) => (
                  <li
                    key={entry.id}
                    className="rounded-[4px] border border-[#e2e2e2] bg-[#f9f9f9] p-2.5 text-xs"
                  >
                    <p className="font-semibold">{entry.title}</p>
                    <p className="font-medium text-[#1a1c1e]">
                      {entry.description}
                    </p>
                    <p className="text-[#64748b]">
                      {formatTaskTimestamp(entry.at)}
                      {entry.actor ? ` · ${entry.actor}` : ''}
                    </p>
                  </li>
                ))}
            </ul>
          </section>
        </aside>
      </div>

      <ConfirmationDialog
        open={
          canTransfer &&
          transferConfirmed &&
          !!selectedRecipient &&
          !transferCandidatesQuery.isError
        }
        title="Transfer Task"
        description={`Transfer ${displayIdentifier(task.taskId)} · ${task.entityName} · ${task.title} from ${formatParticipantLabel(task.currentAssignee)} to ${selectedRecipient?.fullName ?? 'the selected employee'}? Its status will reset to Assigned and the transfer will appear in task history. Current Deadline: ${task.deadlineAt ? formatTaskTimestamp(task.deadlineAt) + ' IST (unchanged)' : 'No deadline'}.`}
        confirmLabel="Transfer Task"
        loading={transferMutation.isPending}
        onConfirm={() => transferMutation.mutate(task)}
        onCancel={() => setTransferConfirmed(false)}
      />

      <ConfirmationDialog
        open={Boolean(acceptConfirmSubmission)}
        title="Accept Task Completion"
        description={`Confirm acceptance of ${displayIdentifier(task.taskId)} ("${task.entityName}"). Completed tasks are permanently preserved and cannot be modified or deleted afterward.`}
        confirmLabel="Accept Completion"
        loading={acceptMutation.isPending}
        onConfirm={() => {
          if (acceptConfirmSubmission) {
            acceptMutation.mutate({
              current: task,
              submission: acceptConfirmSubmission,
            });
          }
        }}
        onCancel={() => setAcceptConfirmSubmission(null)}
      />

      <ConfirmationDialog
        open={deleteConfirmOpen}
        title="Delete Unfinished Task"
        description={`Permanently delete ${displayIdentifier(task.taskId)} ("${task.entityName}")? Completed tasks can never be deleted, and this unfinished task deletion cannot be undone.`}
        confirmLabel="Delete Task"
        destructive
        loading={deleteMutation.isPending}
        onConfirm={() => deleteMutation.mutate(task)}
        onCancel={() => setDeleteConfirmOpen(false)}
      />
    </div>
  );
}
