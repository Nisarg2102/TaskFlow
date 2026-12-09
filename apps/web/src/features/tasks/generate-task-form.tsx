'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import {
  calendarDateSchema,
  entityNameSchema,
  requiredBoundedTextSchema,
  resourceIdSchema,
  taskPrioritySchema,
  taskTitleSchema,
  type CreateTaskRequest,
  type TaskResource,
} from '@tasky/contracts';
import { normalizeEntityName } from '@tasky/utils';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import Link from 'next/link';
import { useId, useMemo, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { ErrorState } from '../../components/feedback/error-state';
import { LoadingState } from '../../components/feedback/loading-state';
import { SuccessFeedback } from '../../components/feedback/success-feedback';
import { PageHeader } from '../../components/layout/page-header';
import { Badge } from '../../components/ui/badge';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { ApiClientError, createIdempotencyKey } from '../../lib/api/api-client';
import { protectedQueryKey } from '../../lib/protected-cache';
import { useSession } from '../../providers/session-provider';
import { getAsiaKolkataTodayIso, invalidateTaskCaches } from './task-helpers';
import { createTask, fetchAssignmentCandidates } from './tasks.api';

const generateTaskFormSchema = z.object({
  title: taskTitleSchema,
  entityName: entityNameSchema,
  taskDate: calendarDateSchema,
  description: requiredBoundedTextSchema(1, 5000, 'Task description'),
  assigneeId: resourceIdSchema,
  priority: taskPrioritySchema,
});

export function GenerateTaskForm() {
  const { apiClient, session, epochVersion } = useSession();
  const queryClient = useQueryClient();
  const accountId = session?.accountId ?? 'anonymous';
  const idempotencyKeyRef = useRef<string>(createIdempotencyKey());
  const descriptionId = useId();
  const assigneeIdField = useId();

  const [createdTask, setCreatedTask] = useState<TaskResource | null>(null);
  const [submitError, setSubmitError] = useState<{
    message: string;
    requestId?: string;
  } | null>(null);

  const candidatesQuery = useQuery({
    queryKey: protectedQueryKey(
      accountId,
      epochVersion,
      'tasks',
      'assignment-candidates',
    ),
    queryFn: () => fetchAssignmentCandidates(apiClient, { pageSize: 100 }),
    enabled: Boolean(session),
  });

  const {
    register,
    handleSubmit,
    watch,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<CreateTaskRequest>({
    resolver: zodResolver(generateTaskFormSchema),
    defaultValues: {
      title: '',
      entityName: '',
      taskDate: getAsiaKolkataTodayIso(),
      description: '',
      assigneeId: '',
      priority: 'NORMAL',
    },
  });

  const rawEntityName = watch('entityName') ?? '';
  const normalizedEntityPreview = useMemo(() => {
    try {
      return rawEntityName.trim() ? normalizeEntityName(rawEntityName) : '';
    } catch {
      return rawEntityName.trim().toUpperCase();
    }
  }, [rawEntityName]);

  const handleReset = () => {
    setSubmitError(null);
    setCreatedTask(null);
    idempotencyKeyRef.current = createIdempotencyKey();
    reset({
      title: '',
      entityName: '',
      taskDate: getAsiaKolkataTodayIso(),
      description: '',
      assigneeId: '',
      priority: 'NORMAL',
    });
  };

  const onSubmit = async (values: CreateTaskRequest) => {
    setSubmitError(null);
    setCreatedTask(null);

    try {
      const task = await createTask(
        apiClient,
        values,
        idempotencyKeyRef.current,
      );
      idempotencyKeyRef.current = createIdempotencyKey();
      setCreatedTask(task);
      reset({
        title: '',
        entityName: '',
        taskDate: getAsiaKolkataTodayIso(),
        description: '',
        assigneeId: '',
        priority: 'NORMAL',
      });
      await invalidateTaskCaches(queryClient, accountId, epochVersion);
    } catch (error) {
      if (error instanceof ApiClientError) {
        setSubmitError({
          message: error.message,
          requestId: error.requestId,
        });
      } else {
        setSubmitError({
          message: 'Unable to generate task. Please retry cleanly.',
        });
      }
    }
  };

  const candidates = candidatesQuery.data?.items ?? [];

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Generate Task"
        description="Create a single-screen task assignment with normalized Entity Name and eligible assignee hierarchy enforcement."
        actions={
          <Button variant="outline" size="sm" onClick={handleReset}>
            Reset Form
          </Button>
        }
      />

      {createdTask ? (
        <div className="flex flex-col gap-3 rounded-[4px] border border-green-200 bg-green-50 p-4">
          <SuccessFeedback
            message={`Task ${createdTask.taskId} created and assigned "${createdTask.title}" for ${createdTask.entityName} in Assigned status.`}
          />
          <div className="flex flex-wrap gap-2">
            <Link
              href={`/tasks/${createdTask.id}`}
              className="inline-flex min-h-[32px] items-center rounded-[4px] border border-[#1d4ed8] bg-[#1d4ed8] px-3 py-1 text-xs font-medium text-white hover:bg-blue-800"
            >
              Open Task Detail
            </Link>
            <Link
              href="/task-log"
              className="inline-flex min-h-[32px] items-center rounded-[4px] border border-[#cbd5e1] bg-white px-3 py-1 text-xs font-medium text-[#1a1c1e] hover:bg-slate-50"
            >
              Go to Task Log
            </Link>
          </div>
        </div>
      ) : null}

      {submitError ? (
        <ErrorState
          title="Could not create task"
          message={submitError.message}
          requestId={submitError.requestId}
        />
      ) : null}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <form
          onSubmit={(event) => {
            void handleSubmit(onSubmit)(event);
          }}
          noValidate
          className="flex flex-col gap-5 rounded-[4px] border border-[#e2e2e2] bg-white p-6 lg:col-span-8"
        >
          <Input
            label="Task Title"
            required
            placeholder="e.g., Statutory compliance filing"
            error={errors.title?.message}
            {...register('title')}
          />

          <div className="grid grid-cols-1 gap-4 md:grid-cols-12">
            <div className="md:col-span-8">
              <Input
                label="Entity Name"
                required
                placeholder="e.g., ABC INDUSTRIES"
                hint={
                  normalizedEntityPreview
                    ? `Normalized Entity Name: ${normalizedEntityPreview}`
                    : 'Automatically trimmed and uppercased for consistent task grouping.'
                }
                error={errors.entityName?.message}
                {...register('entityName')}
              />
            </div>

            <div className="md:col-span-4">
              <Input
                label="Task Date"
                type="date"
                required
                hint="Defaults to today (Asia/Kolkata)"
                error={errors.taskDate?.message}
                {...register('taskDate')}
              />
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <label
              htmlFor={descriptionId}
              className="text-sm font-medium text-[#1a1c1e]"
            >
              Task Description
              <span aria-hidden="true" className="ml-0.5 text-[#760009]">
                *
              </span>
            </label>
            <textarea
              id={descriptionId}
              rows={4}
              required
              aria-invalid={errors.description ? true : undefined}
              placeholder="Provide clear instructions, documents needed, and completion expectations."
              className={`w-full rounded-[4px] border bg-white px-3 py-2 text-sm text-[#1a1c1e] placeholder:text-slate-400 focus:outline-none ${
                errors.description
                  ? 'border-red-700'
                  : 'border-[#e2e2e2] hover:border-[#cbd5e1]'
              }`}
              {...register('description')}
            />
            {errors.description ? (
              <p role="alert" className="text-xs text-red-700">
                {errors.description.message}
              </p>
            ) : null}
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-12">
            <div className="flex flex-col gap-1.5 md:col-span-7">
              <label
                htmlFor={assigneeIdField}
                className="text-sm font-medium text-[#1a1c1e]"
              >
                Assign To
                <span aria-hidden="true" className="ml-0.5 text-[#760009]">
                  *
                </span>
              </label>
              <select
                id={assigneeIdField}
                required
                disabled={candidatesQuery.isLoading}
                aria-invalid={errors.assigneeId ? true : undefined}
                className={`min-h-[40px] w-full rounded-[4px] border bg-white px-3 py-2 text-sm text-[#1a1c1e] ${
                  errors.assigneeId
                    ? 'border-red-700'
                    : 'border-[#e2e2e2] hover:border-[#cbd5e1]'
                }`}
                {...register('assigneeId')}
              >
                <option value="">
                  {candidatesQuery.isLoading
                    ? 'Loading eligible employees…'
                    : 'Select eligible employee'}
                </option>
                {candidates.map((candidate) => (
                  <option key={candidate.id} value={candidate.id}>
                    {candidate.fullName} ({candidate.role}) — {candidate.email}
                  </option>
                ))}
              </select>
              {errors.assigneeId ? (
                <p role="alert" className="text-xs text-red-700">
                  {errors.assigneeId.message}
                </p>
              ) : null}
            </div>

            <fieldset className="flex flex-col gap-1.5 md:col-span-5">
              <legend className="text-sm font-medium text-[#1a1c1e]">
                Priority
              </legend>
              <div className="grid grid-cols-2 gap-2 pt-0.5">
                <label className="flex min-h-[40px] cursor-pointer items-center justify-center gap-2 rounded-[4px] border border-[#cbd5e1] bg-white px-3 py-2 text-sm font-medium text-[#1a1c1e] has-[:checked]:border-[#1d4ed8] has-[:checked]:bg-blue-50">
                  <input
                    type="radio"
                    value="NORMAL"
                    {...register('priority')}
                  />
                  Normal
                </label>
                <label className="flex min-h-[40px] cursor-pointer items-center justify-center gap-2 rounded-[4px] border border-[#cbd5e1] bg-white px-3 py-2 text-sm font-medium text-[#760009] has-[:checked]:border-[#760009] has-[:checked]:bg-red-50">
                  <input
                    type="radio"
                    value="URGENT"
                    {...register('priority')}
                  />
                  Urgent
                </label>
              </div>
            </fieldset>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#e2e2e2] pt-4">
            <p className="text-xs text-[#64748b]">
              New tasks enter <strong>Assigned</strong> status until
              deliberately opened by the assignee.
            </p>
            <Button
              type="submit"
              variant="primary"
              loading={isSubmitting}
              disabled={candidatesQuery.isLoading}
            >
              Generate Task
            </Button>
          </div>
        </form>

        <aside className="flex flex-col gap-3 rounded-[4px] border border-[#e2e2e2] bg-white p-5 lg:col-span-4">
          <div className="flex items-center justify-between border-b border-[#e2e2e2] pb-2">
            <h2 className="text-base font-semibold text-[#1a1c1e]">
              Eligible Assignees
            </h2>
            <Badge variant="neutral">{candidates.length} active</Badge>
          </div>
          {candidatesQuery.isLoading ? (
            <LoadingState label="Loading eligible assignees…" />
          ) : candidatesQuery.error ? (
            <ErrorState
              title="Candidate lookup failed"
              message={
                candidatesQuery.error instanceof ApiClientError
                  ? candidatesQuery.error.message
                  : 'Could not load eligible assignment candidates.'
              }
              onRetry={() => void candidatesQuery.refetch()}
            />
          ) : candidates.length === 0 ? (
            <p className="text-sm text-[#64748b]">
              No active employees fall within your assignment authority.
            </p>
          ) : (
            <ul className="flex max-h-[360px] flex-col gap-2 overflow-y-auto">
              {candidates.map((candidate) => (
                <li
                  key={candidate.id}
                  className="flex items-center justify-between gap-2 rounded-[4px] border border-[#e2e2e2] bg-[#f9f9f9] px-3 py-2"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-[#1a1c1e]">
                      {candidate.fullName}
                    </p>
                    <p className="truncate text-xs text-[#64748b]">
                      {candidate.email}
                    </p>
                  </div>
                  <Badge variant="neutral">{candidate.role}</Badge>
                </li>
              ))}
            </ul>
          )}
        </aside>
      </div>
    </div>
  );
}
