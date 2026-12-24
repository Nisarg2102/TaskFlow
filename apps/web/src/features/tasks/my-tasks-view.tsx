'use client';
import { Deadline, DeadlineFilter } from './deadline';
import {
  ReminderRows,
  ReminderAction,
  usePersonalReminders,
} from './personal-reminder';

import {
  displayIdentifier,
  identifierSearch,
} from '../../lib/display-identifiers';

import type { TaskPriority, TaskResource } from '@tasky/contracts';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useMemo, useState } from 'react';
import { ErrorState } from '../../components/feedback/error-state';
import { SuccessFeedback } from '../../components/feedback/success-feedback';
import { PageHeader } from '../../components/layout/page-header';
import {
  DataTable,
  type AppColumnDef,
} from '../../components/tables/data-table';
import { TaskPriorityBadge, TaskStatusBadge } from '../../components/ui/badge';
import { Button } from '../../components/ui/button';
import { LogSearch } from '../../components/ui/log-search';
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

const STATUS_OPTIONS: ReadonlyArray<{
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

  const [transferSuccess, setTransferSuccess] = useState(false);
  useEffect(() => {
    if (sessionStorage.getItem('taskflow-transfer-success') === '1') {
      sessionStorage.removeItem('taskflow-transfer-success');
      setTransferSuccess(true);
    }
  }, []);

  const [statusFilter, setStatusFilter] = useState<ActiveTaskStatusFilter>('');
  const [activeDue, setActiveDue] = useState<
    '' | 'NONE' | 'HAS' | 'UPCOMING' | 'TODAY' | 'OVERDUE'
  >('');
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
    // One foreground list refresh for time-sensitive filters, including newly overdue rows.
    refetchInterval: (query) =>
      activeDue || query.state.data?.items.some((row) => row.deadlineAt)
        ? 60000
        : false,
    queryKey: protectedQueryKey(
      accountId,
      epochVersion,
      'tasks',
      'my',
      statusFilter,
      activeDue,
      priorityFilter,
      debouncedSearch,
      debouncedEntity,
      sort,
      page,
    ),
    queryFn: () =>
      fetchMyTasks(apiClient, {
        status: statusFilter || undefined,
        deadline: activeDue || undefined,
        priority: priorityFilter || undefined,
        search: identifierSearch(debouncedSearch, 'TASK') || undefined,
        entityName: debouncedEntity || undefined,
        sort,
        page,
        pageSize: 20,
      }),
    enabled: Boolean(session),
  });

  const { mutate: openAssigned } = useMutation({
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

  const { data: reminders, notice } = usePersonalReminders(
    listQuery.data?.items ?? [],
  );
  const columns = useMemo<AppColumnDef<TaskResource>[]>(
    () => [
      {
        id: 'taskId',
        header: 'Task ID',
        cell: ({ row }) => (
          <span className="whitespace-nowrap text-xs text-[#64748b]">
            {displayIdentifier(row.original.taskId)}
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
        id: 'deadline',
        header: 'Deadline',
        cell: ({ row }) => <Deadline task={row.original} />,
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
              <ReminderAction key={item.id} task={item} compact />
              {item.availableActions.open ? (
                <Button
                  variant="primary"
                  size="sm"
                  loading={openingTaskId === item.id}
                  onClick={() => openAssigned(item)}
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
    [openAssigned, openingTaskId],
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
      <SuccessFeedback
        message={transferSuccess ? 'Task transferred successfully.' : null}
      />

      <LogSearch
        label="Search tasks"
        filterLabel="My Tasks filters"
        value={searchInput}
        onSearch={(value) => {
          setSearchInput(value);
          setPage(1);
        }}
        filtered={Boolean(
          statusFilter ||
          entityInput ||
          activeDue ||
          priorityFilter ||
          sort !== 'createdAtDesc',
        )}
        reset={() => {
          setStatusFilter('');
          setEntityInput('');
          setActiveDue('');
          setPriorityFilter('');
          setSort('createdAtDesc');
          setPage(1);
        }}
      >
        <DeadlineFilter
          value={activeDue}
          set={(v) => {
            setActiveDue(v as typeof activeDue);
            setPage(1);
          }}
        />
        <label className="flex flex-col gap-1 text-xs font-medium text-slate-600">
          Status
          <select
            aria-label="Filter by Status"
            value={statusFilter}
            onChange={(event) => {
              setStatusFilter(event.target.value as ActiveTaskStatusFilter);
              setPage(1);
            }}
            className="min-h-[40px] w-full min-w-0 rounded-[4px] border border-[#e2e2e2] bg-white px-3 py-2 text-sm text-[#1a1c1e]"
          >
            {STATUS_OPTIONS.map(({ value, label }) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </label>
        <div className="min-w-0">
          <Input
            label="Filter by Entity Name"
            placeholder="Entity Name…"
            value={entityInput}
            onChange={(event) => {
              setEntityInput(event.target.value);
              setPage(1);
            }}
          />
        </div>

        <div className="min-w-0">
          <label className="flex flex-col gap-1 text-xs font-medium text-slate-600">
            Priority
            <select
              aria-label="Filter by Priority"
              value={priorityFilter}
              onChange={(event) => {
                setPriorityFilter(event.target.value as TaskPriority | '');
                setPage(1);
              }}
              className="min-h-[40px] w-full min-w-0 rounded-[4px] border border-[#e2e2e2] bg-white px-3 py-2 text-sm text-[#1a1c1e]"
            >
              <option value="">All Priorities</option>
              <option value="NORMAL">Normal</option>
              <option value="URGENT">Urgent</option>
            </select>
          </label>
        </div>

        <div className="min-w-0">
          <label className="flex flex-col gap-1 text-xs font-medium text-slate-600">
            Sort by
            <select
              aria-label="Sort My Tasks"
              value={sort}
              onChange={(event) => {
                setSort(event.target.value as typeof sort);
                setPage(1);
              }}
              className="min-h-[40px] w-full min-w-0 rounded-[4px] border border-[#e2e2e2] bg-white px-3 py-2 text-sm text-[#1a1c1e]"
            >
              <option value="createdAtDesc">Newest Created</option>
              <option value="taskDateAsc">Task Date (Earliest First)</option>
              <option value="priorityDesc">Urgent First</option>
              <option value="lastModifiedAtDesc">Recently Updated</option>
            </select>
          </label>
        </div>
      </LogSearch>

      {actionError ? (
        <ErrorState
          title="Task transition failed"
          message={actionError.message}
          requestId={actionError.requestId}
        />
      ) : null}

      {notice}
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
        <ReminderRows.Provider value={reminders}>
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
        </ReminderRows.Provider>
      )}
    </div>
  );
}
