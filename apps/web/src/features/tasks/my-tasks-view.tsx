'use client';

import type { TaskPriority, TaskResource } from '@tasky/contracts';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useMemo, useState } from 'react';
import { ErrorState } from '../../components/feedback/error-state';
import { PageHeader } from '../../components/layout/page-header';
import {
  DataTable,
  type AppColumnDef,
} from '../../components/tables/data-table';
import { TaskPriorityBadge, TaskStatusBadge } from '../../components/ui/badge';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { useDebounce } from '../../hooks/use-debounce';
import { ApiClientError } from '../../lib/api/api-client';
import { protectedQueryKey } from '../../lib/protected-cache';
import { useSession } from '../../providers/session-provider';
import {
  formatParticipantLabel,
  formatTaskCalendarDate,
  invalidateTaskCaches,
} from './task-helpers';
import { fetchMyTasks, openTask } from './tasks.api';

type ActiveTaskStatusFilter =
  '' | 'ASSIGNED' | 'IN_PROGRESS' | 'UNDER_REVIEW' | 'REOPENED';

const STATUS_TABS: ReadonlyArray<{
  readonly value: ActiveTaskStatusFilter;
  readonly label: string;
}> = [
  { value: '', label: 'All Active' },
  { value: 'ASSIGNED', label: 'Assigned' },
  { value: 'IN_PROGRESS', label: 'In Progress' },
  { value: 'UNDER_REVIEW', label: 'Pending Verification' },
  { value: 'REOPENED', label: 'Reopened' },
];

export function MyTasksView() {
  const { apiClient, session, epochVersion } = useSession();
  const queryClient = useQueryClient();
  const router = useRouter();
  const accountId = session?.accountId ?? 'anonymous';

  const [statusFilter, setStatusFilter] = useState<ActiveTaskStatusFilter>('');
  const [priorityFilter, setPriorityFilter] = useState<TaskPriority | ''>('');
  const [searchInput, setSearchInput] = useState('');
  const [entityInput, setEntityInput] = useState('');
  const [sort, setSort] = useState<
    'createdAtDesc' | 'taskDateAsc' | 'priorityDesc' | 'lastModifiedAtDesc'
  >('createdAtDesc');
  const [page, setPage] = useState(1);
  const [actionError, setActionError] = useState<{
    message: string;
    requestId?: string;
  } | null>(null);
  const [openingTaskId, setOpeningTaskId] = useState<string | null>(null);

  const debouncedSearch = useDebounce(searchInput);
  const debouncedEntity = useDebounce(entityInput);

  const listQuery = useQuery({
    queryKey: protectedQueryKey(
      accountId,
      epochVersion,
      'tasks',
      'my',
      statusFilter,
      priorityFilter,
      debouncedSearch,
      debouncedEntity,
      sort,
      page,
    ),
    queryFn: () =>
      fetchMyTasks(apiClient, {
        status: statusFilter || undefined,
        priority: priorityFilter || undefined,
        search: debouncedSearch || undefined,
        entityName: debouncedEntity || undefined,
        sort,
        page,
        pageSize: 20,
      }),
    enabled: Boolean(session),
  });

  const openMutation = useMutation({
    mutationFn: async (task: TaskResource) => {
      setOpeningTaskId(task.id);
      setActionError(null);
      const updated = await openTask(apiClient, task.id, {
        expectedVersion: Number(task.version),
      });
      await invalidateTaskCaches(queryClient, accountId, epochVersion, task.id);
      return updated;
    },
    onSuccess: (updated) => {
      setOpeningTaskId(null);
      router.push(`/tasks/${updated.id}`);
    },
    onError: (error) => {
      setOpeningTaskId(null);
      if (error instanceof ApiClientError) {
        setActionError({
          message: error.message,
          requestId: error.requestId,
        });
      } else {
        setActionError({ message: 'Unable to open task cleanly.' });
      }
    },
  });

  const columns = useMemo<AppColumnDef<TaskResource>[]>(
    () => [
      {
        id: 'taskId',
        header: 'Task ID',
        cell: ({ row }) => (
          <span className="font-mono text-xs text-[#64748b]">
            {row.original.taskId}
          </span>
        ),
      },
      {
        id: 'entityName',
        header: 'Entity Name',
        cell: ({ row }) => (
          <div className="flex flex-col">
            <span className="font-semibold text-[#1a1c1e]">
              {row.original.entityName}
            </span>
            <span className="text-xs text-[#64748b]">{row.original.title}</span>
          </div>
        ),
      },
      {
        id: 'taskDate',
        header: 'Task Date',
        cell: ({ row }) => (
          <span className="tabular-nums text-xs text-[#1a1c1e]">
            {formatTaskCalendarDate(row.original.taskDate)}
          </span>
        ),
      },
      {
        id: 'assigner',
        header: 'Assigner',
        cell: ({ row }) => (
          <span className="text-xs text-[#1a1c1e]">
            {formatParticipantLabel(row.original.currentAssigner)}
          </span>
        ),
      },
      {
        id: 'priority',
        header: 'Priority',
        cell: ({ row }) => (
          <TaskPriorityBadge priority={row.original.priority} />
        ),
      },
      {
        id: 'status',
        header: 'Status',
        cell: ({ row }) => <TaskStatusBadge status={row.original.status} />,
      },
      {
        id: 'actions',
        header: 'Action',
        cell: ({ row }) => {
          const item = row.original;
          return (
            <div className="flex flex-wrap items-center gap-2">
              {item.availableActions.open ? (
                <Button
                  variant="primary"
                  size="sm"
                  loading={openingTaskId === item.id}
                  onClick={() => openMutation.mutate(item)}
                >
                  Open Task
                </Button>
              ) : null}
              <Link
                href={`/tasks/${item.id}`}
                className="inline-flex min-h-[32px] items-center rounded-[4px] border border-[#cbd5e1] bg-white px-3 py-1 text-xs font-medium text-[#1a1c1e] hover:bg-slate-50"
              >
                View Details
              </Link>
            </div>
          );
        },
      },
    ],
    [openMutation, openingTaskId],
  );

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="My Tasks"
        description="Active tasks currently assigned to you. Passive viewing never alters task status; select Open Task to begin or resume work."
        actions={
          <Link
            href="/task-log"
            className="inline-flex min-h-[36px] items-center rounded-[4px] border border-[#cbd5e1] bg-white px-3 py-1.5 text-sm font-medium text-[#1a1c1e] hover:bg-slate-50"
          >
            View Completed History
          </Link>
        }
      />

      <div
        role="tablist"
        aria-label="Filter personal tasks by status"
        className="flex flex-wrap gap-2 border-b border-[#e2e2e2] pb-3"
      >
        {STATUS_TABS.map((tab) => {
          const active = statusFilter === tab.value;
          return (
            <button
              key={tab.value || 'ALL'}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => {
                setStatusFilter(tab.value);
                setPage(1);
              }}
              className={`min-h-[36px] rounded-[4px] border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                active
                  ? 'border-[#760009] bg-[#760009] text-white'
                  : 'border-[#e2e2e2] bg-white text-[#1a1c1e] hover:bg-slate-50'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      <section
        aria-label="My Tasks filters"
        className="grid grid-cols-1 gap-3 rounded-[4px] border border-[#e2e2e2] bg-white p-4 md:grid-cols-12"
      >
        <div className="md:col-span-4">
          <Input
            label="Search tasks"
            hideLabel
            type="search"
            placeholder="Search by Task ID, title, or entity name…"
            value={searchInput}
            onChange={(event) => {
              setSearchInput(event.target.value);
              setPage(1);
            }}
          />
        </div>

        <div className="md:col-span-3">
          <Input
            label="Filter by Entity Name"
            hideLabel
            placeholder="Filter by exact Entity Name…"
            value={entityInput}
            onChange={(event) => {
              setEntityInput(event.target.value);
              setPage(1);
            }}
          />
        </div>

        <div className="md:col-span-2">
          <select
            aria-label="Filter by Priority"
            value={priorityFilter}
            onChange={(event) => {
              setPriorityFilter(event.target.value as TaskPriority | '');
              setPage(1);
            }}
            className="min-h-[40px] w-full rounded-[4px] border border-[#e2e2e2] bg-white px-3 py-2 text-sm text-[#1a1c1e]"
          >
            <option value="">All Priorities</option>
            <option value="NORMAL">Normal</option>
            <option value="URGENT">Urgent</option>
          </select>
        </div>

        <div className="md:col-span-3">
          <select
            aria-label="Sort My Tasks"
            value={sort}
            onChange={(event) => {
              setSort(event.target.value as typeof sort);
              setPage(1);
            }}
            className="min-h-[40px] w-full rounded-[4px] border border-[#e2e2e2] bg-white px-3 py-2 text-sm text-[#1a1c1e]"
          >
            <option value="createdAtDesc">Newest Created</option>
            <option value="taskDateAsc">Task Date (Earliest First)</option>
            <option value="priorityDesc">Urgent First</option>
            <option value="lastModifiedAtDesc">Recently Updated</option>
          </select>
        </div>
      </section>

      {actionError ? (
        <ErrorState
          title="Task transition failed"
          message={actionError.message}
          requestId={actionError.requestId}
        />
      ) : null}

      {listQuery.error ? (
        <ErrorState
          title="Could not load personal tasks"
          message={
            listQuery.error instanceof ApiClientError
              ? listQuery.error.message
              : 'Failed to retrieve assigned tasks.'
          }
          requestId={
            listQuery.error instanceof ApiClientError
              ? listQuery.error.requestId
              : undefined
          }
          onRetry={() => void listQuery.refetch()}
        />
      ) : (
        <DataTable
          caption="My active assigned tasks"
          data={listQuery.data?.items ?? []}
          columns={columns}
          loading={listQuery.isLoading}
          emptyTitle="No matching active tasks"
          emptyDescription="Tasks assigned to you appear here until completed."
          pagination={
            listQuery.data
              ? {
                  page: listQuery.data.pagination.page,
                  totalPages: listQuery.data.pagination.totalPages,
                  totalCount: listQuery.data.pagination.totalItems,
                  onPageChange: setPage,
                }
              : undefined
          }
        />
      )}
    </div>
  );
}
