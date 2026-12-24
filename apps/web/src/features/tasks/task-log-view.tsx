'use client';

import { Deadline, DeadlineFilter } from './deadline';
import {
  displayIdentifier,
  identifierSearch,
} from '../../lib/display-identifiers';

import type {
  CompletedTaskItem,
  TaskAssignmentStateFilter,
  TaskOwnershipFilter,
  TaskPriority,
  TaskResource,
} from '@tasky/contracts';
import { asiaKolkataDateRangeToUtcBounds } from '@tasky/utils';
import { useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { ErrorState } from '../../components/feedback/error-state';
import { PageHeader } from '../../components/layout/page-header';
import {
  DataTable,
  type AppColumnDef,
} from '../../components/tables/data-table';
import {
  Badge,
  TaskPriorityBadge,
  TaskStatusBadge,
} from '../../components/ui/badge';
import { LogSearch } from '../../components/ui/log-search';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { useDebounce } from '../../hooks/use-debounce';
import { ApiClientError } from '../../lib/api/api-client';
import { protectedQueryKey } from '../../lib/protected-cache';
import { useSession } from '../../providers/session-provider';
import {
  formatParticipantLabel,
  formatTaskCalendarDate,
  formatTaskTimestamp,
} from './task-helpers';
import { TaskMetrics } from '../dashboard/task-metrics';
import { fetchActiveTasks, fetchCompletedTasks } from './tasks.api';

type TaskLogViewMode = 'active' | 'completed';

export function TaskLogView() {
  const { apiClient, session, epochVersion } = useSession();
  const accountId = session?.accountId ?? 'anonymous';
  const role = session?.role;
  const showOrganizationTotals =
    role === 'ADMIN' || role === 'HEAD' || role === 'HOD';
  const canGenerateTask = Boolean(role);

  const [viewMode, setViewMode] = useState<TaskLogViewMode>('active');

  // Active filters
  const [activeSearch, setActiveSearch] = useState('');
  const [activeEntity, setActiveEntity] = useState('');
  const [activeStatus, setActiveStatus] = useState<
    '' | 'ASSIGNED' | 'IN_PROGRESS' | 'UNDER_REVIEW' | 'REOPENED'
  >('');
  const [activeDue, setActiveDue] = useState<
    '' | 'NONE' | 'HAS' | 'UPCOMING' | 'TODAY' | 'OVERDUE'
  >('');
  const [activePriority, setActivePriority] = useState<TaskPriority | ''>('');
  const [ownership, setOwnership] = useState<TaskOwnershipFilter>('ALL');
  const [assignmentState, setAssignmentState] =
    useState<TaskAssignmentStateFilter>('ALL');
  const [activeDateType, setActiveDateType] = useState<
    'TASK_DATE' | 'CREATED_AT' | 'LAST_MODIFIED_AT' | 'SUBMISSION_DATE'
  >('TASK_DATE');
  const [activeDateFrom, setActiveDateFrom] = useState('');
  const [activeDateTo, setActiveDateTo] = useState('');
  const [activeSort, setActiveSort] = useState<
    | 'createdAtDesc'
    | 'createdAtAsc'
    | 'lastModifiedAtDesc'
    | 'taskDateAsc'
    | 'taskDateDesc'
    | 'priorityDesc'
  >('createdAtDesc');
  const [activePage, setActivePage] = useState(1);

  const debouncedActiveSearch = useDebounce(activeSearch);
  const debouncedActiveEntity = useDebounce(activeEntity);

  // Hydrate initial Active Task Log filters when navigating from dashboard charts
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const sp = new URLSearchParams(window.location.search);
    if (sp.get('view') === 'completed') setViewMode('completed');
    if (sp.get('ownership') === 'INVOLVED') setOwnership('INVOLVED');
    if (sp.get('ownership') === 'MANAGED_BY_ME') setOwnership('MANAGED_BY_ME');
    if (sp.get('assignmentState') === 'UNASSIGNED')
      setAssignmentState('UNASSIGNED');
    if (sp.get('search')) setActiveSearch(sp.get('search')!);
    const qEntity = sp.get('entityName');
    const qStatus = sp.get('status');
    const qPriority = sp.get('priority');
    const qDateType = sp.get('dateType');
    const qDateFrom = sp.get('dateFrom');
    const qDateTo = sp.get('dateTo');

    if (qEntity) setActiveEntity(qEntity);
    if (
      qStatus === 'ASSIGNED' ||
      qStatus === 'IN_PROGRESS' ||
      qStatus === 'UNDER_REVIEW' ||
      qStatus === 'REOPENED'
    ) {
      setActiveStatus(qStatus);
    }
    if (qPriority === 'NORMAL' || qPriority === 'URGENT') {
      setActivePriority(qPriority);
    }
    if (
      qDateType === 'TASK_DATE' ||
      qDateType === 'CREATED_AT' ||
      qDateType === 'SUBMISSION_DATE' ||
      qDateType === 'LAST_MODIFIED_AT'
    ) {
      setActiveDateType(qDateType);
    }
    if (qDateFrom) setActiveDateFrom(qDateFrom);
    if (qDateTo) setActiveDateTo(qDateTo);
  }, []);

  // Completed filters
  const [completedSearch, setCompletedSearch] = useState('');
  const [completedEntity, setCompletedEntity] = useState('');
  const [historyDue, setHistoryDue] = useState<
    '' | 'NONE' | 'ON_TIME' | 'LATE'
  >('');
  const [completedPriority, setCompletedPriority] = useState<TaskPriority | ''>(
    '',
  );
  const [completedDateFrom, setCompletedDateFrom] = useState('');
  const [completedDateTo, setCompletedDateTo] = useState('');
  const [completedLimit, setCompletedLimit] = useState(25);
  const [cursorStack, setCursorStack] = useState<Array<string | undefined>>([
    undefined,
  ]);

  const debouncedCompletedSearch = useDebounce(completedSearch);
  const debouncedCompletedEntity = useDebounce(completedEntity);

  const completedBoundsResult = useMemo(() => {
    if (
      completedDateFrom &&
      completedDateTo &&
      completedDateFrom > completedDateTo
    ) {
      return {
        error: 'Completed Date "From" must not follow "To".',
        completedFrom: undefined,
        completedTo: undefined,
      };
    }

    const completedFrom = completedDateFrom
      ? asiaKolkataDateRangeToUtcBounds(
          completedDateFrom,
          completedDateFrom,
        ).startInclusive.toISOString()
      : undefined;
    const completedTo = completedDateTo
      ? asiaKolkataDateRangeToUtcBounds(
          completedDateTo,
          completedDateTo,
        ).endExclusive.toISOString()
      : undefined;

    return { error: null, completedFrom, completedTo };
  }, [completedDateFrom, completedDateTo]);

  const currentCursor = cursorStack[cursorStack.length - 1];

  const resetCompletedPagination = () => {
    setCursorStack([undefined]);
  };

  const activeQuery = useQuery({
    // One foreground list refresh for time-sensitive filters, including newly overdue rows.
    refetchInterval: (query) =>
      activeDue || query.state.data?.items.some((row) => row.deadlineAt)
        ? 60000
        : false,
    queryKey: protectedQueryKey(
      accountId,
      epochVersion,
      'tasks',
      'log-active',
      debouncedActiveSearch,
      debouncedActiveEntity,
      activeStatus,
      activeDue,
      activePriority,
      ownership,
      assignmentState,
      activeDateType,
      activeDateFrom,
      activeDateTo,
      activeSort,
      activePage,
    ),
    queryFn: () =>
      fetchActiveTasks(apiClient, {
        search: identifierSearch(debouncedActiveSearch, 'TASK') || undefined,
        entityName: debouncedActiveEntity || undefined,
        status: activeStatus || undefined,
        deadline: activeDue || undefined,
        priority: activePriority || undefined,
        ownership,
        assignmentState,
        dateType: activeDateType,
        dateFrom: activeDateFrom || undefined,
        dateTo: activeDateTo || undefined,
        sort: activeSort,
        page: activePage,
        pageSize: 25,
      }),
    enabled:
      Boolean(session) &&
      viewMode === 'active' &&
      !(activeDateFrom && activeDateTo && activeDateFrom > activeDateTo),
  });

  const completedQuery = useQuery({
    queryKey: protectedQueryKey(
      accountId,
      epochVersion,
      'tasks',
      'log-completed',
      debouncedCompletedSearch,
      debouncedCompletedEntity,
      historyDue,
      completedPriority,
      completedBoundsResult.completedFrom,
      completedBoundsResult.completedTo,
      completedLimit,
      currentCursor ?? 'PAGE_1',
    ),
    queryFn: () =>
      fetchCompletedTasks(apiClient, {
        search: identifierSearch(debouncedCompletedSearch, 'TASK') || undefined,
        entityName: debouncedCompletedEntity || undefined,
        deadline: historyDue || undefined,
        priority: completedPriority || undefined,
        completedFrom: completedBoundsResult.completedFrom,
        completedTo: completedBoundsResult.completedTo,
        limit: completedLimit,
        cursor: currentCursor,
      }),
    enabled:
      Boolean(session) &&
      viewMode === 'completed' &&
      !completedBoundsResult.error,
  });

  const activeColumns = useMemo<AppColumnDef<TaskResource>[]>(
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
        header: 'Entity Name & Title',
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
        header: 'Current Assigner',
        cell: ({ row }) => (
          <span className="text-xs text-[#1a1c1e]">
            {formatParticipantLabel(row.original.currentAssigner)}
          </span>
        ),
      },
      {
        id: 'assignee',
        header: 'Assigned To',
        cell: ({ row }) =>
          row.original.currentAssignee ? (
            <span className="text-xs text-[#1a1c1e]">
              {formatParticipantLabel(row.original.currentAssignee)}
            </span>
          ) : (
            <Badge variant="warning">Unassigned</Badge>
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
        id: 'action',
        header: 'Action',
        cell: ({ row }) => (
          <Link
            href={`/tasks/${row.original.id}`}
            className="inline-flex min-h-[32px] items-center rounded-[4px] border border-[#cbd5e1] bg-white px-3 py-1 text-xs font-medium text-[#1a1c1e] hover:bg-slate-50"
          >
            View
          </Link>
        ),
      },
    ],
    [],
  );

  const completedColumns = useMemo<AppColumnDef<CompletedTaskItem>[]>(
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
        header: 'Entity Name & Title',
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
        id: 'completedAt',
        header: 'Completed At (IST)',
        cell: ({ row }) => (
          <span className="tabular-nums text-xs text-[#1a1c1e]">
            {formatTaskTimestamp(row.original.completedAt)}
          </span>
        ),
      },
      {
        id: 'completedEmployee',
        header: 'Completed By',
        cell: ({ row }) => (
          <span className="text-xs text-[#1a1c1e]">
            {formatParticipantLabel(
              row.original.completedEmployee,
              'Historical',
            )}
          </span>
        ),
      },
      {
        id: 'historicalAssigner',
        header: 'Assigner at Completion',
        cell: ({ row }) => (
          <span className="text-xs text-[#1a1c1e]">
            {formatParticipantLabel(
              row.original.historicalAssigner,
              'Historical',
            )}
          </span>
        ),
      },
      {
        id: 'reviewer',
        header: 'Accepted By',
        cell: ({ row }) => (
          <span className="text-xs text-[#1a1c1e]">
            {formatParticipantLabel(row.original.reviewer, 'Historical')}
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
        id: 'action',
        header: 'History Record',
        cell: ({ row }) => (
          <Link
            href={`/tasks/${row.original.id}`}
            className="inline-flex min-h-[32px] items-center rounded-[4px] border border-[#cbd5e1] bg-white px-3 py-1 text-xs font-medium text-[#1a1c1e] hover:bg-slate-50"
          >
            Inspect
          </Link>
        ),
      },
    ],
    [],
  );

  const activeDateRangeInvalid = Boolean(
    activeDateFrom && activeDateTo && activeDateFrom > activeDateTo,
  );

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Task Log"
        description="Authorized registry separating active operational tasks from permanently stored completed history."
        actions={
          canGenerateTask ? (
            <Link
              href="/generate-task"
              className="inline-flex min-h-[36px] items-center rounded-[4px] border border-[#760009] bg-[#760009] px-3 py-1.5 text-sm font-medium text-white hover:bg-[#991b1b]"
            >
              Generate Task
            </Link>
          ) : undefined
        }
      />

      <div
        role="tablist"
        aria-label="Task Log view mode"
        className="flex flex-wrap gap-2 border-b border-[#e2e2e2] pb-3"
      >
        <button
          type="button"
          role="tab"
          aria-selected={viewMode === 'active'}
          onClick={() => setViewMode('active')}
          className={`min-h-[38px] rounded-[4px] border px-4 py-1.5 text-sm font-medium transition-colors cursor-pointer ${
            viewMode === 'active'
              ? 'border-[#760009] bg-[#760009] text-white'
              : 'border-[#e2e2e2] bg-white text-[#1a1c1e] hover:bg-slate-50'
          }`}
        >
          Active Tasks
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={viewMode === 'completed'}
          onClick={() => setViewMode('completed')}
          className={`min-h-[38px] rounded-[4px] border px-4 py-1.5 text-sm font-medium transition-colors cursor-pointer ${
            viewMode === 'completed'
              ? 'border-[#760009] bg-[#760009] text-white'
              : 'border-[#e2e2e2] bg-white text-[#1a1c1e] hover:bg-slate-50'
          }`}
        >
          Completed History
        </button>
      </div>

      {viewMode === 'active' ? (
        <>
          {showOrganizationTotals && (
            <section
              aria-label="Organization Tasks"
              className="rounded-xl border border-slate-200 bg-white p-5"
            >
              <h2 className="text-lg font-semibold">Organization Tasks</h2>
              <p className="text-sm text-slate-600">
                Active tasks visible to you across all pages, matching the
                filters below.
              </p>
              {activeQuery.data?.summary && (
                <TaskMetrics
                  total={activeQuery.data.pagination.totalItems}
                  counts={activeQuery.data.summary}
                />
              )}
            </section>
          )}
          <LogSearch
            key="Active"
            label="Search active tasks"
            value={activeSearch}
            onSearch={(value) => {
              setActiveSearch(value);
              setActivePage(1);
            }}
            filtered={Boolean(
              activeEntity ||
              activeStatus ||
              activeDue ||
              activePriority ||
              ownership !== 'ALL' ||
              assignmentState !== 'ALL' ||
              activeDateType !== 'TASK_DATE' ||
              activeDateFrom ||
              activeDateTo ||
              activeSort !== 'createdAtDesc',
            )}
            reset={() => {
              setActiveEntity('');
              setActiveStatus('');
              setActiveDue('');
              setActivePriority('');
              setOwnership('ALL');
              setAssignmentState('ALL');
              setActiveDateType('TASK_DATE');
              setActiveDateFrom('');
              setActiveDateTo('');
              setActiveSort('createdAtDesc');
              setActivePage(1);
            }}
          >
            {' '}
            <div className="min-w-0">
              <Input
                label="Entity Name"
                hideLabel
                placeholder="Entity Name…"
                value={activeEntity}
                onChange={(event) => {
                  setActiveEntity(event.target.value);
                  setActivePage(1);
                }}
              />
            </div>
            <div className="min-w-0">
              <select
                aria-label="Active Status"
                value={activeStatus}
                onChange={(event) => {
                  setActiveStatus(event.target.value as typeof activeStatus);
                  setActivePage(1);
                }}
                className="min-h-[40px] w-full min-w-0 rounded-[4px] border border-[#e2e2e2] bg-white px-3 py-2 text-sm text-[#1a1c1e]"
              >
                <option value="">All Active Statuses</option>
                <option value="ASSIGNED">Assigned</option>
                <option value="IN_PROGRESS">In Progress</option>
                <option value="UNDER_REVIEW">Pending Verification</option>
                <option value="REOPENED">Reopened</option>
              </select>
            </div>
            <DeadlineFilter
              value={activeDue}
              set={(v) => {
                setActiveDue(v as typeof activeDue);
                setActivePage(1);
              }}
            />
            <div className="min-w-0">
              <select
                aria-label="Active Priority"
                value={activePriority}
                onChange={(event) => {
                  setActivePriority(event.target.value as TaskPriority | '');
                  setActivePage(1);
                }}
                className="min-h-[40px] w-full min-w-0 rounded-[4px] border border-[#e2e2e2] bg-white px-3 py-2 text-sm text-[#1a1c1e]"
              >
                <option value="">All Priorities</option>
                <option value="NORMAL">Normal</option>
                <option value="URGENT">Urgent</option>
              </select>
            </div>
            {role ? (
              <div className="min-w-0">
                <select
                  aria-label="Ownership Scope"
                  value={ownership}
                  onChange={(event) => {
                    setOwnership(event.target.value as TaskOwnershipFilter);
                    setActivePage(1);
                  }}
                  className="min-h-[40px] w-full min-w-0 rounded-[4px] border border-[#e2e2e2] bg-white px-3 py-2 text-sm text-[#1a1c1e]"
                >
                  <option value="ALL">Ownership: All Visible</option>
                  <option value="INVOLVED">My involvement</option>
                  <option value="MANAGED_BY_ME">Managed by Me</option>
                  {role !== 'ADMIN' ? (
                    <option value="ASSIGNED_TO_ME">Assigned to Me</option>
                  ) : null}
                </select>
              </div>
            ) : null}
            {role ? (
              <div className="min-w-0">
                <select
                  aria-label="Assignment State"
                  value={assignmentState}
                  onChange={(event) => {
                    setAssignmentState(
                      event.target.value as TaskAssignmentStateFilter,
                    );
                    setActivePage(1);
                  }}
                  className="min-h-[40px] w-full min-w-0 rounded-[4px] border border-[#e2e2e2] bg-white px-3 py-2 text-sm text-[#1a1c1e]"
                >
                  <option value="ALL">Assignment: All</option>
                  <option value="ASSIGNED">Assigned Only</option>
                  <option value="UNASSIGNED">Unassigned Only</option>
                </select>
              </div>
            ) : null}
            <div className="min-w-0">
              <select
                aria-label="Active Date Field"
                value={activeDateType}
                onChange={(event) => {
                  setActiveDateType(
                    event.target.value as typeof activeDateType,
                  );
                  setActivePage(1);
                }}
                className="min-h-[40px] w-full min-w-0 rounded-[4px] border border-[#e2e2e2] bg-white px-3 py-2 text-sm text-[#1a1c1e]"
              >
                <option value="TASK_DATE">Task Date</option>
                <option value="CREATED_AT">Created Date</option>
                <option value="SUBMISSION_DATE">Submission Date</option>
                <option value="LAST_MODIFIED_AT">Updated Date</option>
              </select>
            </div>
            <div className="min-w-0">
              <Input
                label="From"
                type="date"
                value={activeDateFrom}
                onChange={(event) => {
                  setActiveDateFrom(event.target.value);
                  setActivePage(1);
                }}
              />
            </div>
            <div className="min-w-0">
              <Input
                label="To"
                type="date"
                value={activeDateTo}
                onChange={(event) => {
                  setActiveDateTo(event.target.value);
                  setActivePage(1);
                }}
              />
            </div>
            <div className="min-w-0">
              <select
                aria-label="Sort Active Tasks"
                value={activeSort}
                onChange={(event) => {
                  setActiveSort(event.target.value as typeof activeSort);
                  setActivePage(1);
                }}
                className="min-h-[40px] w-full rounded-[4px] border border-[#e2e2e2] bg-white px-3 py-2 text-sm text-[#1a1c1e]"
              >
                <option value="createdAtDesc">Newest Created</option>
                <option value="taskDateAsc">Task Date (Earliest First)</option>
                <option value="taskDateDesc">Task Date (Latest First)</option>
                <option value="priorityDesc">Priority (Urgent First)</option>
                <option value="lastModifiedAtDesc">Recently Modified</option>
              </select>
            </div>
          </LogSearch>

          {activeDateRangeInvalid ? (
            <ErrorState
              title="Invalid date range"
              message='The "From" date filter cannot follow "To".'
            />
          ) : activeQuery.error ? (
            <ErrorState
              title="Could not load active tasks"
              message={
                activeQuery.error instanceof ApiClientError
                  ? activeQuery.error.message
                  : 'Failed to retrieve active tasks.'
              }
              requestId={
                activeQuery.error instanceof ApiClientError
                  ? activeQuery.error.requestId
                  : undefined
              }
              onRetry={() => void activeQuery.refetch()}
            />
          ) : (
            <DataTable
              caption="Active organizational task log"
              data={activeQuery.data?.items ?? []}
              columns={activeColumns}
              loading={activeQuery.isLoading}
              emptyTitle="No active tasks match your filters"
              emptyDescription="Completed tasks are archived permanently in the Completed History tab."
              pagination={
                activeQuery.data
                  ? {
                      page: activeQuery.data.pagination.page,
                      totalPages: activeQuery.data.pagination.totalPages,
                      totalCount: showOrganizationTotals
                        ? activeQuery.data.pagination.totalItems
                        : undefined,
                      onPageChange: setActivePage,
                    }
                  : undefined
              }
            />
          )}
        </>
      ) : (
        <>
          <LogSearch
            key="Completed"
            label="Search completed history"
            value={completedSearch}
            onSearch={(value) => {
              setCompletedSearch(value);
              resetCompletedPagination();
            }}
            filtered={Boolean(
              completedEntity ||
              historyDue ||
              completedPriority ||
              completedLimit !== 25 ||
              completedDateFrom ||
              completedDateTo,
            )}
            reset={() => {
              setCompletedEntity('');
              setHistoryDue('');
              setCompletedPriority('');
              setCompletedLimit(25);
              setCompletedDateFrom('');
              setCompletedDateTo('');
              resetCompletedPagination();
            }}
          >
            {' '}
            <div className="min-w-0">
              <Input
                label="Filter completed by Entity Name"
                hideLabel
                placeholder="Entity Name…"
                value={completedEntity}
                onChange={(event) => {
                  setCompletedEntity(event.target.value);
                  resetCompletedPagination();
                }}
              />
            </div>
            <DeadlineFilter
              completed
              value={historyDue}
              set={(v) => {
                setHistoryDue(v as typeof historyDue);
                resetCompletedPagination();
              }}
            />
            <div className="min-w-0">
              <select
                aria-label="Completed Priority"
                value={completedPriority}
                onChange={(event) => {
                  setCompletedPriority(event.target.value as TaskPriority | '');
                  resetCompletedPagination();
                }}
                className="min-h-[40px] w-full min-w-0 rounded-[4px] border border-[#e2e2e2] bg-white px-3 py-2 text-sm text-[#1a1c1e]"
              >
                <option value="">All Priorities</option>
                <option value="NORMAL">Normal</option>
                <option value="URGENT">Urgent</option>
              </select>
            </div>
            <div className="min-w-0">
              <select
                aria-label="History Page Size"
                value={completedLimit}
                onChange={(event) => {
                  setCompletedLimit(Number(event.target.value));
                  resetCompletedPagination();
                }}
                className="min-h-[40px] w-full min-w-0 rounded-[4px] border border-[#e2e2e2] bg-white px-3 py-2 text-sm text-[#1a1c1e]"
              >
                <option value={25}>25 per page</option>
                <option value={50}>50 per page</option>
                <option value={100}>100 per page</option>
              </select>
            </div>
            <div className="min-w-0">
              <Input
                label="Completed Date From (IST)"
                type="date"
                value={completedDateFrom}
                onChange={(event) => {
                  setCompletedDateFrom(event.target.value);
                  resetCompletedPagination();
                }}
              />
            </div>
            <div className="min-w-0">
              <Input
                label="Completed Date To (IST)"
                type="date"
                value={completedDateTo}
                onChange={(event) => {
                  setCompletedDateTo(event.target.value);
                  resetCompletedPagination();
                }}
              />
            </div>
          </LogSearch>

          {completedBoundsResult.error ? (
            <ErrorState
              title="Invalid completed history filter range"
              message={completedBoundsResult.error}
            />
          ) : completedQuery.error ? (
            <ErrorState
              title="Could not load completed task history"
              message={
                completedQuery.error instanceof ApiClientError
                  ? completedQuery.error.message
                  : 'Failed to retrieve completed task history.'
              }
              requestId={
                completedQuery.error instanceof ApiClientError
                  ? completedQuery.error.requestId
                  : undefined
              }
              onRetry={() => {
                resetCompletedPagination();
                void completedQuery.refetch();
              }}
            />
          ) : (
            <div className="flex flex-col gap-3">
              <DataTable
                caption="Completed task history"
                data={completedQuery.data?.items ?? []}
                columns={completedColumns}
                loading={completedQuery.isLoading}
                emptyTitle="No completed tasks match your filters"
                emptyDescription="Accepted completions are stored permanently and remain read-only."
              />
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#64748b]">
                <span>
                  Page {cursorStack.length} (ordered chronologically by newest
                  acceptance timestamp)
                </span>
                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={
                      cursorStack.length <= 1 || completedQuery.isFetching
                    }
                    onClick={() =>
                      setCursorStack((prev) =>
                        prev.length > 1 ? prev.slice(0, -1) : prev,
                      )
                    }
                  >
                    Previous
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={
                      !completedQuery.data?.pagination.hasMore ||
                      !completedQuery.data.pagination.nextCursor ||
                      completedQuery.isFetching
                    }
                    onClick={() => {
                      const next = completedQuery.data?.pagination.nextCursor;
                      if (next) {
                        setCursorStack((prev) => [...prev, next]);
                      }
                    }}
                  >
                    Next
                  </Button>
                </div>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
