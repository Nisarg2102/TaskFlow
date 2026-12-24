'use client';

import { displayIdentifier } from '../../lib/display-identifiers';

import { createPortal } from 'react-dom';
import { TaskMetrics } from './task-metrics';
import type {
  DashboardDateType,
  DashboardFilterQuery,
  TaskPriority,
} from '@tasky/contracts';

import { useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { ErrorState } from '../../components/feedback/error-state';
import { LoadingState } from '../../components/feedback/loading-state';
import { TaskStatusBadge } from '../../components/ui/badge';
import { Button } from '../../components/ui/button';
import { useDebounce } from '../../hooks/use-debounce';
import { protectedQueryKey } from '../../lib/protected-cache';
import { useSession } from '../../providers/session-provider';
import { getAsiaKolkataTodayIso } from '../tasks/task-helpers';
import {
  ActiveTaskDonutChart,
  type ActiveStatusKey,
} from './charts/active-task-donut-chart';
import { computeAgeDateRange } from './charts/chart-theme';
import { EmployeeWorkloadBubbleChart } from './charts/employee-workload-bubble-chart';
import { EmployeeWorkloadRankingChart } from './charts/employee-workload-ranking-chart';
import { EntityDistributionTreemap } from './charts/entity-distribution-treemap';
import { TaskGenerationTrendChart } from './charts/task-generation-trend-chart';
import { TaskPriorityDistributionChart } from './charts/task-priority-distribution-chart';
import { TaskStatusPriorityChart } from './charts/task-status-priority-chart';
import { UnfinishedTaskAgeChart } from './charts/unfinished-task-age-chart';
import {
  fetchDashboardActionRequired,
  fetchDashboardDistributions,
  fetchDashboardEntities,
  fetchDashboardOverview,
  fetchDashboardRecentTasks,
  fetchDashboardTaskAge,
  fetchDashboardTrends,
  fetchIndividualWorkload,
  fetchWorkloadList,
} from './dashboard.api';

const dashboardTitles = {
  ADMIN: 'Organization Overview',
  HEAD: 'HOD (Head) Dashboard',
  HOD: 'HOD Dashboard',
  MEMBER: 'Your Task Queue',
};

type DashboardTabId = 'overview' | 'analytics' | 'workload';

function CompactEmptyBox({
  title,
  description,
}: {
  readonly title: string;
  readonly description: string;
}) {
  return (
    <div className="flex min-h-[58px] flex-col items-center justify-center rounded-[4px] border border-dashed border-[#cbd5e1] bg-[#f9f9f9] px-3 py-1.5 text-center">
      <p className="text-xs font-semibold text-[#1a1c1e]">{title}</p>
      <p className="mt-0.5 text-[11px] text-[#64748b]">{description}</p>
    </div>
  );
}

export function RoleDashboardView() {
  const router = useRouter();
  const { apiClient, session, epochVersion } = useSession();
  const accountId = session?.accountId ?? 'anonymous';
  const role = session?.role ?? 'MEMBER';
  const isManager = role === 'ADMIN' || role === 'HEAD' || role === 'HOD';
  const isAdminOrHead = role === 'ADMIN' || role === 'HEAD';
  const [tools, setTools] = useState<HTMLElement | null>(null);
  useEffect(() => setTools(document.getElementById('dashboard-tools')), []);
  const [showReplies, setShowReplies] = useState(false);

  const availableTabs: ReadonlyArray<{
    readonly id: DashboardTabId;
    readonly label: string;
  }> = [
    { id: 'overview', label: 'Overview' },
    { id: 'analytics', label: 'Analytics' },
    { id: 'workload', label: isManager ? 'Workload' : 'My Workload' },
  ];

  const [activeTab, setActiveTab] = useState<DashboardTabId>('overview');
  const effectiveTab: DashboardTabId = availableTabs.some(
    (t) => t.id === activeTab,
  )
    ? activeTab
    : 'overview';
  const tabButtonRefs = useRef<
    Partial<Record<DashboardTabId, HTMLButtonElement | null>>
  >({});

  const [entityInput, setEntityInput] = useState('');
  const debouncedEntity = useDebounce(entityInput);
  const [priority, setPriority] = useState<TaskPriority | ''>('');
  const [dateType, setDateType] =
    useState<DashboardDateType>('GENERATION_DATE');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [granularity, setGranularity] = useState<'DAY' | 'WEEK' | 'MONTH'>(
    'DAY',
  );

  const [selectedEmployeeId, setSelectedEmployeeId] = useState<string | null>(
    null,
  );

  useEffect(() => {
    if (!selectedEmployeeId) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setSelectedEmployeeId(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedEmployeeId]);

  const workloadFilters: Partial<DashboardFilterQuery> = {
    search: debouncedEntity.trim() || undefined,
    priority: priority || undefined,
    dateType: dateFrom || dateTo ? dateType : undefined,
    dateFrom: dateFrom || undefined,
    dateTo: dateTo || undefined,
  };

  const filters: Partial<DashboardFilterQuery> = {
    ...workloadFilters,
    ownership: 'INVOLVED',
  };

  const filterKey = `${debouncedEntity}|${priority}|${dateType}|${dateFrom}|${dateTo}`;

  const overviewQuery = useQuery({
    queryKey: protectedQueryKey(
      accountId,
      epochVersion,
      'dashboard',
      'overview',
      filterKey,
    ),
    queryFn: () => fetchDashboardOverview(apiClient, filters),
    enabled: Boolean(session),
  });

  const actionRequiredQuery = useQuery({
    queryKey: protectedQueryKey(
      accountId,
      epochVersion,
      'dashboard',
      'action-required',
      filterKey,
    ),
    queryFn: () => fetchDashboardActionRequired(apiClient, filters),
    enabled: Boolean(session && effectiveTab === 'overview'),
  });

  const distributionsQuery = useQuery({
    queryKey: protectedQueryKey(
      accountId,
      epochVersion,
      'dashboard',
      'distributions',
      filterKey,
    ),
    queryFn: () => fetchDashboardDistributions(apiClient, filters),
    enabled: Boolean(session && effectiveTab === 'analytics'),
  });

  const trendsQuery = useQuery({
    queryKey: protectedQueryKey(
      accountId,
      epochVersion,
      'dashboard',
      'trends',
      granularity,
      filterKey,
    ),
    queryFn: () => fetchDashboardTrends(apiClient, granularity, filters),
    enabled: Boolean(session && effectiveTab === 'analytics'),
  });

  const taskAgeQuery = useQuery({
    queryKey: protectedQueryKey(
      accountId,
      epochVersion,
      'dashboard',
      'task-age',
      filterKey,
    ),
    queryFn: () => fetchDashboardTaskAge(apiClient, filters),
    enabled: Boolean(session && effectiveTab === 'analytics'),
  });

  const assignedToMeQuery = useQuery({
    queryKey: protectedQueryKey(
      accountId,
      epochVersion,
      'dashboard',
      'recent-assigned-to-me',
      filterKey,
    ),
    queryFn: () =>
      fetchDashboardRecentTasks(apiClient, 'assigned-to-me', 5, filters),
    enabled: Boolean(
      session && role !== 'ADMIN' && effectiveTab === 'overview',
    ),
  });

  const assignedByMeQuery = useQuery({
    queryKey: protectedQueryKey(
      accountId,
      epochVersion,
      'dashboard',
      'recent-assigned-by-me',
      filterKey,
    ),
    queryFn: () =>
      fetchDashboardRecentTasks(apiClient, 'assigned-by-me', 5, filters),
    enabled: Boolean(session && effectiveTab === 'overview'),
  });

  const entitiesQuery = useQuery({
    queryKey: protectedQueryKey(
      accountId,
      epochVersion,
      'dashboard',
      'entities',
      filterKey,
    ),
    queryFn: () => fetchDashboardEntities(apiClient, filters),
    enabled: Boolean(session && effectiveTab === 'analytics'),
  });

  const workloadQuery = useQuery({
    queryKey: protectedQueryKey(
      accountId,
      epochVersion,
      'workload',
      'list',
      filterKey,
    ),
    queryFn: () => fetchWorkloadList(apiClient, workloadFilters),
    enabled: Boolean(session && effectiveTab === 'workload'),
  });

  const individualWorkloadQuery = useQuery({
    queryKey: protectedQueryKey(
      accountId,
      epochVersion,
      'workload',
      'detail',
      selectedEmployeeId ?? 'none',
      filterKey,
    ),
    queryFn: () =>
      fetchIndividualWorkload(apiClient, selectedEmployeeId!, workloadFilters),
    enabled: Boolean(session && selectedEmployeeId),
  });

  const personalWorkload =
    role === 'MEMBER' ? workloadQuery.data?.items[0] : undefined;
  const overview = overviewQuery.data;
  const actionRequired = actionRequiredQuery.data;
  const distributions = distributionsQuery.data;
  const taskAge = taskAgeQuery.data;
  const trends = trendsQuery.data;
  const taskLogHref = (params: Record<string, string | undefined>) => {
    const defaults = {
      ownership: 'INVOLVED',
      search: filters.search,
      priority: filters.priority,
      dateType:
        filters.dateType === 'GENERATION_DATE'
          ? 'CREATED_AT'
          : filters.dateType,
      dateFrom: filters.dateFrom,
      dateTo: filters.dateTo,
    };

    const searchParams = new URLSearchParams();
    for (const [k, v] of Object.entries({ ...defaults, ...params })) {
      if (v) searchParams.set(k, v);
    }
    const qs = searchParams.toString();
    return '/task-log?' + qs;
  };

  const navigateToTaskLog = (params: Record<string, string | undefined>) =>
    router.push(taskLogHref(params));
  const selectTabByIndex = (nextIndex: number) => {
    const wrappedIndex =
      ((nextIndex % availableTabs.length) + availableTabs.length) %
      availableTabs.length;
    const nextTab = availableTabs[wrappedIndex]!;
    setActiveTab(nextTab.id);
    tabButtonRefs.current[nextTab.id]?.focus();
  };

  const controls = (
    <div className="flex min-w-0 items-center justify-end gap-1">
      <input
        aria-label="Search tasks, entities or people"
        type="search"
        maxLength={200}
        value={entityInput}
        onChange={(event) => setEntityInput(event.target.value)}
        placeholder="Search tasks, entities or people…"
        className="min-w-0 w-full max-w-sm rounded-lg bg-slate-100 px-2 py-2 text-sm"
      />
      <button
        type="button"
        popoverTarget="dash-filters"
        className="rounded-lg border border-slate-300 bg-white px-2 py-2 text-sm font-semibold text-[#800020]"
      >
        Filters{priority || dateFrom || dateTo ? ' •' : ''}
      </button>
    </div>
  );
  return (
    <div className="flex flex-col gap-4">
      {tools ? createPortal(controls, tools) : controls}
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            {dashboardTitles[role]}
          </h1>
          <p className="text-sm text-slate-600">
            {!isManager && effectiveTab === 'workload'
              ? 'Your personal assignments'
              : 'Tasks you currently manage or are assigned to.'}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3 text-sm font-semibold text-[#800020]">
          <Link href="/task-log">
            {isManager ? 'Organization Tasks' : 'View Task Log'} →
          </Link>
          <Link
            className="rounded-lg bg-[#800020] px-4 py-2.5 text-white"
            href="/generate-task"
          >
            ＋ Generate Task
          </Link>
        </div>
      </header>
      <section
        id="dash-filters"
        popover="auto"
        aria-label="Dashboard Filters"
        className="fixed inset-auto top-16 right-3 z-50 w-[min(94vw,830px)] rounded-xl border border-slate-200 bg-white p-5 shadow-xl"
      >
        <form
          className="grid grid-cols-2 gap-3 md:grid-cols-4"
          onSubmit={(event) => {
            event.preventDefault();
            document.getElementById('dash-filters')?.hidePopover();
          }}
        >
          <div className="flex flex-col gap-0.5 min-w-0">
            <label
              htmlFor="dash-priority"
              className="text-[11px] font-medium text-[#64748b]"
            >
              Priority
            </label>
            <select
              id="dash-priority"
              value={priority}
              onChange={(e) =>
                setPriority((e.target.value as TaskPriority | '') ?? '')
              }
              className="h-[34px] w-full min-w-0 rounded-[4px] border border-[#e2e2e2] bg-white px-2.5 text-xs text-[#1a1c1e] focus:border-[#760009] focus:outline-none"
            >
              <option value="">All Priorities</option>
              <option value="NORMAL">Normal</option>
              <option value="URGENT">Urgent</option>
            </select>
          </div>
          <div className="flex flex-col gap-0.5 min-w-0">
            <label
              htmlFor="dash-date-type"
              className="text-[11px] font-medium text-[#64748b]"
            >
              Date Type
            </label>
            <select
              id="dash-date-type"
              value={dateType}
              onChange={(e) => setDateType(e.target.value as DashboardDateType)}
              className="h-[34px] w-full min-w-0 rounded-[4px] border border-[#e2e2e2] bg-white px-2.5 text-xs text-[#1a1c1e] focus:border-[#760009] focus:outline-none"
            >
              <option value="GENERATION_DATE">Generation Date</option>
              <option value="TASK_DATE">Task Date</option>
              <option value="SUBMISSION_DATE">Submission Date</option>
              {role === 'MEMBER' ? (
                <option value="APPROVAL_DATE">Approval Date</option>
              ) : null}
            </select>
          </div>
          <div className="flex flex-col gap-0.5 min-w-0">
            <label
              htmlFor="dash-date-from"
              className="text-[11px] font-medium text-[#64748b]"
            >
              From
            </label>
            <input
              id="dash-date-from"
              type="date"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
              className="h-[34px] w-full min-w-0 rounded-[4px] border border-[#e2e2e2] bg-white px-2 text-xs text-[#1a1c1e] focus:border-[#760009] focus:outline-none"
            />
          </div>
          <div className="flex flex-col gap-0.5 min-w-0">
            <label
              htmlFor="dash-date-to"
              className="text-[11px] font-medium text-[#64748b]"
            >
              To
            </label>
            <div className="flex gap-1.5">
              <input
                id="dash-date-to"
                type="date"
                value={dateTo}
                onChange={(e) => setDateTo(e.target.value)}
                className="h-[34px] w-full min-w-0 rounded-[4px] border border-[#e2e2e2] bg-white px-2 text-xs text-[#1a1c1e] focus:border-[#760009] focus:outline-none"
              />
            </div>
          </div>
          <div className="col-span-full flex justify-between">
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setPriority('');
                setDateType('GENERATION_DATE');
                setDateFrom('');
                setDateTo('');
              }}
            >
              Reset Filters
            </Button>
            <Button type="submit">Done</Button>
          </div>
        </form>
      </section>
      {priority || dateFrom || dateTo || entityInput ? (
        <div className="flex flex-wrap gap-3 text-sm text-[#800020]">
          {entityInput && (
            <button onClick={() => setEntityInput('')}>{entityInput} ×</button>
          )}
          {priority && (
            <button onClick={() => setPriority('')}>{priority} ×</button>
          )}
          {(dateFrom || dateTo) && (
            <button
              onClick={() => {
                setDateFrom('');
                setDateTo('');
              }}
            >
              {dateType.replaceAll('_', ' ')} · {dateFrom || 'Any'} –{' '}
              {dateTo || 'Any'} ×
            </button>
          )}
          <button
            onClick={() => {
              setEntityInput('');
              setPriority('');
              setDateType('GENERATION_DATE');
              setDateFrom('');
              setDateTo('');
            }}
          >
            Clear all
          </button>
        </div>
      ) : null}
      {/* Internal Horizontal Tab Navigation */}
      <nav
        aria-label="Dashboard Sections"
        className="border-b border-[#e2e2e2]"
      >
        <div
          role="tablist"
          aria-label="Dashboard Views"
          className="flex overflow-x-auto"
          onKeyDown={(event) => {
            const currentIdx = availableTabs.findIndex(
              (t) => t.id === effectiveTab,
            );
            if (event.key === 'ArrowRight') {
              event.preventDefault();
              selectTabByIndex(currentIdx + 1);
            } else if (event.key === 'ArrowLeft') {
              event.preventDefault();
              selectTabByIndex(currentIdx - 1);
            } else if (event.key === 'Home') {
              event.preventDefault();
              selectTabByIndex(0);
            } else if (event.key === 'End') {
              event.preventDefault();
              selectTabByIndex(availableTabs.length - 1);
            }
          }}
        >
          {availableTabs.map((tab) => {
            const selected = effectiveTab === tab.id;
            return (
              <button
                key={tab.id}
                ref={(el) => {
                  tabButtonRefs.current[tab.id] = el;
                }}
                id={`dashboard-tab-${tab.id}`}
                type="button"
                role="tab"
                aria-selected={selected}
                tabIndex={selected ? 0 : -1}
                onClick={() => setActiveTab(tab.id)}
                className={`relative shrink-0 cursor-pointer whitespace-nowrap rounded-t-[4px] px-4 py-1.5 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#800020]/50 sm:text-sm ${
                  selected
                    ? 'border-b-[3px] border-[#800020] text-[#800020]'
                    : 'border-b-[3px] border-transparent text-[#64748b] hover:bg-white/80 hover:text-[#1a1c1e]'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </nav>

      {/* TAB 1: Overview (Default Tab) */}
      {effectiveTab === 'overview' ? (
        <div
          role="tabpanel"
          id="dashboard-panel-overview"
          aria-labelledby="dashboard-tab-overview"
          tabIndex={0}
          className="flex flex-col gap-4"
        >
          <section
            aria-label="Task Overview Metrics"
            className="rounded-xl border border-slate-200 bg-white shadow-sm"
          >
            {overviewQuery.isLoading ? (
              <LoadingState label="Loading totals…" rows={1} />
            ) : overviewQuery.error ? (
              <ErrorState
                title="Unable to load totals"
                message={overviewQuery.error.message}
                onRetry={() => void overviewQuery.refetch()}
              />
            ) : overview ? (
              <TaskMetrics
                total={overview.unfinishedTasks}
                counts={{
                  ASSIGNED: overview.statusCounts.assigned,
                  IN_PROGRESS: overview.statusCounts.inProgress,
                  UNDER_REVIEW: overview.statusCounts.underReview,
                  REOPENED: overview.statusCounts.reopened,
                  urgent: overview.priorityCounts.urgent,
                }}
              />
            ) : null}
          </section>
          {actionRequiredQuery.error ? (
            <ErrorState
              title="Unable to load actions"
              message={actionRequiredQuery.error.message}
              onRetry={() => void actionRequiredQuery.refetch()}
            />
          ) : actionRequired ? (
            <section
              aria-label="Action Required"
              className="grid gap-3 sm:grid-cols-2 xl:grid-cols-[repeat(auto-fit,minmax(195px,1fr))]"
            >
              {[
                {
                  label: 'Awaiting My Review',
                  value: actionRequired.completionApprovalsAwaitingMeCount,
                  action: 'Review tasks',
                  href: taskLogHref({
                    ownership: 'MANAGED_BY_ME',
                    status: 'UNDER_REVIEW',
                  }),
                  icon: 'M5 4h14v17H5z M9 2h6v4H9z M8 13l3 3 5-6',
                },
                ...(isManager
                  ? [
                      {
                        label: 'Unassigned Tasks',
                        value: actionRequired.unassignedTasksCount,
                        action: 'Assign tasks',
                        href: taskLogHref({
                          ownership: 'MANAGED_BY_ME',
                          assignmentState: 'UNASSIGNED',
                        }),
                        icon: 'M15 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0 M3 21a8 8 0 0 1 16 0 M19 6h4 M21 4v4',
                      },
                    ]
                  : []),
                ...(isAdminOrHead
                  ? [
                      {
                        label: 'Registration Requests',
                        value: actionRequired.pendingRegistrationsCount,
                        action: 'Review requests',
                        href: '/request-log',
                        icon: 'M2 5h20v15H2z M6 15h4 M6 10h4 M14 11h5 M14 15h5',
                      },
                    ]
                  : []),
                {
                  label: 'Queries Awaiting My Reply',
                  value: actionRequired.privateQueriesAwaitingReplyCount,
                  action: 'Reply to queries',
                  href: '',
                  icon: 'M3 4h18v14H9l-6 4z M7 9h10 M7 13h6',
                },
              ].map((card) => (
                <div
                  key={card.label}
                  className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm"
                >
                  <svg
                    aria-hidden="true"
                    className="size-12 shrink-0 rounded-xl bg-rose-100 p-2.5 text-[#800020]"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.6"
                    strokeLinejoin="round"
                  >
                    <path d={card.icon} />
                  </svg>
                  <div className="text-sm">
                    <strong className="block text-3xl">{card.value}</strong>
                    {card.label}
                    <div className="mt-2 font-semibold text-[#800020]">
                      {card.href ? (
                        <Link href={card.href}>{card.action} →</Link>
                      ) : (
                        <button
                          aria-expanded={showReplies}
                          onClick={() => setShowReplies(!showReplies)}
                        >
                          {card.action} →
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </section>
          ) : null}
          {showReplies && actionRequired && (
            <section className="rounded-xl border bg-white p-4">
              <h2 className="font-semibold">
                Tasks with queries awaiting your reply
              </h2>
              {actionRequired.replyTasks?.length ? (
                actionRequired.replyTasks.map((task) => (
                  <Link
                    className="block py-2 text-[#800020]"
                    href={'/tasks/' + task.id}
                    key={task.id}
                  >
                    <span className="text-black">{task.entityName}</span> ·{' '}
                    {task.title} →
                  </Link>
                ))
              ) : (
                <p>No queries awaiting your reply.</p>
              )}
            </section>
          )}
          <section
            aria-label="Recent Assignment Queues"
            className={role === 'ADMIN' ? '' : 'grid gap-4 xl:grid-cols-2'}
          >
            {[
              assignedByMeQuery,
              ...(role === 'ADMIN' ? [] : [assignedToMeQuery]),
            ].map((query, index) => (
              <div
                key={index}
                className="min-w-0 rounded-xl border border-slate-200 bg-white p-4 shadow-sm"
              >
                <div className="mb-3 flex items-center justify-between gap-2">
                  <h2 className="text-lg font-semibold">
                    {index
                      ? 'Recently Assigned to Me'
                      : 'Recently Assigned by Me'}
                  </h2>
                  <Link
                    className="text-sm font-semibold text-[#800020]"
                    href={taskLogHref({
                      ownership: index ? 'ASSIGNED_TO_ME' : 'MANAGED_BY_ME',
                    })}
                  >
                    View All →
                  </Link>
                </div>
                {query.isLoading ? (
                  <LoadingState label="Loading tasks…" rows={2} />
                ) : query.error ? (
                  <ErrorState
                    title="Unable to load assignments"
                    message={query.error.message}
                    onRetry={() => void query.refetch()}
                  />
                ) : query.data?.items.length ? (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                      <thead className="bg-slate-100 text-xs">
                        <tr>
                          {[
                            'Entity Name',
                            'Task',
                            index ? 'Assigned By' : 'Assigned To',
                            'Status',
                          ].map((label) => (
                            <th className="p-2" key={label}>
                              {label}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {query.data.items.map((item) => (
                          <tr
                            key={item.id}
                            className="border-b border-slate-100"
                          >
                            <td className="p-2 font-medium text-black">
                              <Link
                                className="text-black hover:underline"
                                href={'/tasks/' + item.id}
                              >
                                {item.entityName}
                              </Link>
                            </td>
                            <td className="p-2">{item.title}</td>
                            <td className="p-2">
                              {index
                                ? item.assignedByName
                                : item.assigneeName || 'Unassigned'}
                            </td>
                            <td className="p-2">
                              <TaskStatusBadge status={item.status} />
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <p>No matching assignments.</p>
                )}
              </div>
            ))}
          </section>
        </div>
      ) : null}
      {/* TAB 2: Analytics (6 Approved Charts — 3-col x 2-row Desktop Grid) */}
      {effectiveTab === 'analytics' ? (
        <div
          role="tabpanel"
          id="dashboard-panel-analytics"
          aria-labelledby="dashboard-tab-analytics"
          tabIndex={0}
          className="flex flex-col gap-2"
        >
          {/* Row 1: Generation Trends (5/12) + Active Tasks Donut (3/12) + Status vs Priority (4/12) */}
          <section
            aria-label="Analytics Row 1"
            className="grid grid-cols-1 gap-2.5 md:grid-cols-2 lg:grid-cols-12"
          >
            <div className="lg:col-span-5">
              <TaskGenerationTrendChart
                role={role}
                granularity={granularity}
                onGranularityChange={setGranularity}
                data={trends}
                isLoading={trendsQuery.isLoading}
                isFetching={trendsQuery.isFetching}
                error={trendsQuery.error}
                onRetry={() => void trendsQuery.refetch()}
              />
            </div>
            <div className="lg:col-span-3">
              <ActiveTaskDonutChart
                role={role}
                data={distributions}
                isLoading={distributionsQuery.isLoading}
                isFetching={distributionsQuery.isFetching}
                error={distributionsQuery.error}
                onRetry={() => void distributionsQuery.refetch()}
                onSelectStatus={(status: ActiveStatusKey) =>
                  navigateToTaskLog({
                    status,

                    priority: priority || undefined,
                  })
                }
              />
            </div>
            <div className="md:col-span-2 lg:col-span-4">
              <TaskStatusPriorityChart
                data={distributions}
                isLoading={distributionsQuery.isLoading}
                isFetching={distributionsQuery.isFetching}
                error={distributionsQuery.error}
                onRetry={() => void distributionsQuery.refetch()}
                onSelectStatusPriority={(status, selectedPriority) =>
                  navigateToTaskLog({
                    status,
                    priority: selectedPriority,
                  })
                }
              />
            </div>
          </section>

          {/* Row 2: Task Priority Distribution (4/12) + Unfinished Task Age (4/12) + Entity Treemap (4/12) */}
          <section
            aria-label="Analytics Row 2"
            className="grid grid-cols-1 gap-2.5 md:grid-cols-2 lg:grid-cols-12"
          >
            <div className="lg:col-span-4">
              <TaskPriorityDistributionChart
                normalCount={overview?.priorityCounts.normal ?? 0}
                urgentCount={overview?.priorityCounts.urgent ?? 0}
                isLoading={overviewQuery.isLoading}
                isFetching={overviewQuery.isFetching}
                error={overviewQuery.error}
                onRetry={() => void overviewQuery.refetch()}
                onSelectPriority={(selectedPriority) =>
                  navigateToTaskLog({
                    priority: selectedPriority,
                  })
                }
              />
            </div>
            <div className="lg:col-span-4">
              <UnfinishedTaskAgeChart
                data={taskAge}
                isLoading={taskAgeQuery.isLoading}
                isFetching={taskAgeQuery.isFetching}
                error={taskAgeQuery.error}
                onRetry={() => void taskAgeQuery.refetch()}
                onSelectAgeBucket={(bucket) => {
                  const bounds = computeAgeDateRange(
                    bucket,
                    getAsiaKolkataTodayIso(),
                  );
                  navigateToTaskLog({
                    dateType: 'CREATED_AT',
                    dateFrom: bounds.dateFrom,
                    dateTo: bounds.dateTo,

                    priority: priority || undefined,
                  });
                }}
              />
            </div>
            <div className="md:col-span-2 lg:col-span-4">
              <EntityDistributionTreemap
                data={entitiesQuery.data}
                isLoading={entitiesQuery.isLoading}
                isFetching={entitiesQuery.isFetching}
                error={entitiesQuery.error}
                onRetry={() => void entitiesQuery.refetch()}
                onSelectEntity={(entityName) =>
                  navigateToTaskLog({
                    entityName,
                    priority: priority || undefined,
                  })
                }
              />
            </div>
          </section>
        </div>
      ) : null}

      {role === 'MEMBER' && effectiveTab === 'workload' && (
        <div
          role="tabpanel"
          id="dashboard-panel-workload"
          aria-labelledby="dashboard-tab-workload"
          tabIndex={0}
          className="flex flex-col gap-4"
        >
          <section
            aria-label="My Personal Workload"
            className="rounded-xl border border-slate-200 bg-white shadow-sm"
          >
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 p-4">
              <div>
                <h2 className="text-lg font-semibold">My Personal Workload</h2>
                <p className="text-sm text-slate-600">
                  Active tasks assigned to you
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-4">
                {overview?.statusCounts.completed !== undefined && (
                  <Link
                    href="/task-log?view=completed"
                    className="flex items-center gap-2 text-sm font-semibold text-[#800020] hover:underline"
                  >
                    <span>Completed Tasks</span>
                    <span className="rounded-full bg-rose-50 px-2.5 py-1 tabular-nums">
                      {overview.statusCounts.completed}
                    </span>
                    <span aria-hidden="true">→</span>
                  </Link>
                )}
                {personalWorkload && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() =>
                      setSelectedEmployeeId(personalWorkload.employeeId)
                    }
                  >
                    Inspect
                  </Button>
                )}
              </div>
            </div>
            {workloadQuery.isLoading ? (
              <LoadingState label="Loading personal workload…" rows={1} />
            ) : workloadQuery.error ? (
              <ErrorState
                title="Unable to load personal workload"
                message={workloadQuery.error.message}
                onRetry={() => void workloadQuery.refetch()}
              />
            ) : personalWorkload ? (
              <TaskMetrics
                total={personalWorkload.unfinishedTasks}
                counts={{
                  ASSIGNED: personalWorkload.assigned,
                  IN_PROGRESS: personalWorkload.inProgress,
                  UNDER_REVIEW: personalWorkload.underReview,
                  REOPENED: personalWorkload.reopened,
                  urgent: personalWorkload.urgentUnfinished,
                }}
              />
            ) : (
              <CompactEmptyBox
                title="No workload rows"
                description="Your personal workload breakdown appears here."
              />
            )}
          </section>

          {personalWorkload && !workloadQuery.error && (
            <div className="grid gap-4 md:grid-cols-2">
              <ActiveTaskDonutChart
                role={role}
                data={{
                  statusDistribution: [
                    {
                      key: 'ASSIGNED',
                      label: 'Assigned',
                      count: personalWorkload.assigned,
                    },
                    {
                      key: 'IN_PROGRESS',
                      label: 'In Progress',
                      count: personalWorkload.inProgress,
                    },
                    {
                      key: 'UNDER_REVIEW',
                      label: 'Under Review',
                      count: personalWorkload.underReview,
                    },
                    {
                      key: 'REOPENED',
                      label: 'Reopened',
                      count: personalWorkload.reopened,
                    },
                  ],
                }}
                isLoading={workloadQuery.isLoading}
                isFetching={workloadQuery.isFetching}
                error={workloadQuery.error}
                onRetry={() => void workloadQuery.refetch()}
                onSelectStatus={(status) =>
                  navigateToTaskLog({ ownership: 'ASSIGNED_TO_ME', status })
                }
              />
              <TaskPriorityDistributionChart
                normalCount={
                  personalWorkload.unfinishedTasks -
                  personalWorkload.urgentUnfinished
                }
                urgentCount={personalWorkload.urgentUnfinished}
                isLoading={workloadQuery.isLoading}
                isFetching={workloadQuery.isFetching}
                error={workloadQuery.error}
                onRetry={() => void workloadQuery.refetch()}
                onSelectPriority={(priority) =>
                  navigateToTaskLog({ ownership: 'ASSIGNED_TO_ME', priority })
                }
              />
            </div>
          )}
        </div>
      )}
      {/* TAB 3: Workload (Management Roles Only — Side-by-Side) */}
      {isManager && effectiveTab === 'workload' ? (
        <div
          role="tabpanel"
          id="dashboard-panel-workload"
          aria-labelledby="dashboard-tab-workload"
          tabIndex={0}
        >
          <section
            aria-label="Authorized Employee Workload Visualizations"
            className="grid grid-cols-1 gap-2.5 lg:grid-cols-2"
          >
            <EmployeeWorkloadBubbleChart
              items={workloadQuery.data?.items ?? []}
              isLoading={workloadQuery.isLoading}
              isFetching={workloadQuery.isFetching}
              error={workloadQuery.error}
              onRetry={() => void workloadQuery.refetch()}
              onInspectEmployee={(employeeId) =>
                setSelectedEmployeeId(employeeId)
              }
            />
            <EmployeeWorkloadRankingChart
              items={workloadQuery.data?.items ?? []}
              isLoading={workloadQuery.isLoading}
              isFetching={workloadQuery.isFetching}
              error={workloadQuery.error}
              onRetry={() => void workloadQuery.refetch()}
              onInspectEmployee={(employeeId) =>
                setSelectedEmployeeId(employeeId)
              }
            />
          </section>
        </div>
      ) : null}

      {/* Individual Workload Drill-Down Modal (WORK-02) */}
      {selectedEmployeeId ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              setSelectedEmployeeId(null);
            }
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-label="Employee Workload Detail"
            className="max-h-[85dvh] w-full max-w-2xl overflow-y-auto rounded-[4px] border-2 border-[#760009] bg-white p-5 shadow-xl"
          >
            <div className="mb-3 flex items-center justify-between gap-2">
              <h2 className="text-base font-semibold text-[#1a1c1e]">
                Individual Workload Details
              </h2>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setSelectedEmployeeId(null)}
              >
                Close Details
              </Button>
            </div>
            {individualWorkloadQuery.isLoading ? (
              <LoadingState label="Loading employee workload tasks…" rows={2} />
            ) : individualWorkloadQuery.error ? (
              <ErrorState
                title="Workload unavailable"
                message={individualWorkloadQuery.error.message}
              />
            ) : individualWorkloadQuery.data ? (
              <div className="flex flex-col gap-3">
                <div className="text-sm font-medium text-[#1a1c1e]">
                  {individualWorkloadQuery.data.fullName} (
                  {individualWorkloadQuery.data.role}) —{' '}
                  {individualWorkloadQuery.data.unfinishedTasks} unfinished
                  active task(s)
                </div>
                {individualWorkloadQuery.data.activeTasks.length ? (
                  <ul className="flex flex-col gap-2">
                    {individualWorkloadQuery.data.activeTasks.map((t) => (
                      <li
                        key={t.id}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-[4px] border border-[#e2e2e2] bg-[#f9f9f9] p-2.5 text-xs"
                      >
                        <div>
                          <Link
                            href={`/tasks/${t.id}`}
                            className="font-semibold text-black hover:underline"
                          >
                            {t.entityName}
                          </Link>{' '}
                          ·{' '}
                          <span className="whitespace-nowrap">
                            {displayIdentifier(t.taskId)}
                          </span>{' '}
                          · {t.title}
                        </div>
                        <TaskStatusBadge status={t.status} />
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-xs text-[#64748b]">
                    No active unfinished tasks assigned to this employee.
                  </p>
                )}
              </div>
            ) : null}
          </section>
        </div>
      ) : null}
    </div>
  );
}
