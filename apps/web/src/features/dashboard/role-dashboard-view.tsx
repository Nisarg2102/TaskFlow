'use client';

import type {
  DashboardDateType,
  DashboardFilterQuery,
  DashboardRecentTaskItem,
  TaskPriority,
} from '@tasky/contracts';
import { formatCalendarDate } from '@tasky/utils';
import { useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import { useState } from 'react';
import { EmptyState } from '../../components/feedback/empty-state';
import { ErrorState } from '../../components/feedback/error-state';
import { LoadingState } from '../../components/feedback/loading-state';
import { PageHeader } from '../../components/layout/page-header';
import { Badge, TaskStatusBadge } from '../../components/ui/badge';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { useDebounce } from '../../hooks/use-debounce';
import { protectedQueryKey } from '../../lib/protected-cache';
import { useSession } from '../../providers/session-provider';
import { formatTaskTimestamp } from '../tasks/task-helpers';
import {
  fetchDashboardActionRequired,
  fetchDashboardCompletions,
  fetchDashboardDistributions,
  fetchDashboardEmployees,
  fetchDashboardEntities,
  fetchDashboardMyWork,
  fetchDashboardOverview,
  fetchDashboardPrivateQueries,
  fetchDashboardRecentActivities,
  fetchDashboardRecentTasks,
  fetchDashboardRegistrations,
  fetchDashboardTaskAge,
  fetchDashboardTrends,
  fetchIndividualWorkload,
  fetchWorkloadList,
} from './dashboard.api';

function RecentTaskCard({ item }: { readonly item: DashboardRecentTaskItem }) {
  return (
    <li className="flex flex-col gap-1.5 rounded-[4px] border border-[#e2e2e2] bg-[#f9f9f9] p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Link
          href={`/tasks/${item.id}`}
          className="text-sm font-semibold text-[#1a1c1e] hover:text-[#760009] hover:underline"
        >
          {item.entityName}
        </Link>
        <div className="flex items-center gap-1.5">
          {item.priority === 'URGENT' ? (
            <Badge variant="danger">Urgent</Badge>
          ) : (
            <Badge variant="neutral">Normal</Badge>
          )}
          <TaskStatusBadge status={item.status} />
        </div>
      </div>
      <div className="text-xs text-[#1a1c1e]">
        <span className="font-mono text-[#64748b]">{item.taskId}</span> ·{' '}
        {item.title}
      </div>
      <div className="flex flex-wrap justify-between gap-2 text-xs text-[#64748b]">
        <span>
          Assigned by {item.assignedByName} →{' '}
          {item.isUnassigned ? 'Unassigned' : (item.assigneeName ?? 'Employee')}
        </span>
        <span>
          Task Date: {formatCalendarDate(item.taskDate)} ·{' '}
          {formatTaskTimestamp(item.relevantTimestamp)}
        </span>
      </div>
    </li>
  );
}

function getRoleHeadline(role: string): { title: string; subtitle: string } {
  switch (role) {
    case 'ADMIN':
      return {
        title: 'Organization Overview',
        subtitle:
          'Active operational task monitoring, action queues, generation trends, and employee workload.',
      };
    case 'HEAD':
      return {
        title: 'HOD (Head) Dashboard',
        subtitle:
          'Personal assignments, managed operational tasks, authorized member workload, and registrations.',
      };
    case 'HOD':
      return {
        title: 'HOD Dashboard',
        subtitle:
          'Personal assignments, managed active tasks, authorized member workload, and private queries.',
      };
    default:
      return {
        title: 'Your Task Queue',
        subtitle:
          'Personal assignments, completion progress, upcoming Task Dates, and active focus items.',
      };
  }
}

export function RoleDashboardView() {
  const { apiClient, session, epochVersion } = useSession();
  const accountId = session?.accountId ?? 'anonymous';
  const role = session?.role ?? 'MEMBER';
  const isManager = role === 'ADMIN' || role === 'HEAD' || role === 'HOD';
  const isAdminOrHead = role === 'ADMIN' || role === 'HEAD';
  const isHeadOrHod = role === 'HEAD' || role === 'HOD';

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
  const [myWorkDate, setMyWorkDate] = useState('');
  const [selectedEmployeeId, setSelectedEmployeeId] = useState<string | null>(
    null,
  );

  const filters: Partial<DashboardFilterQuery> = {
    entityName: debouncedEntity || undefined,
    priority: priority || undefined,
    dateType: dateFrom || dateTo ? dateType : undefined,
    dateFrom: dateFrom || undefined,
    dateTo: dateTo || undefined,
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
    ),
    queryFn: () => fetchDashboardActionRequired(apiClient),
    enabled: Boolean(session),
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
    enabled: Boolean(session),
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
    enabled: Boolean(session),
  });

  const myWorkQuery = useQuery({
    queryKey: protectedQueryKey(
      accountId,
      epochVersion,
      'dashboard',
      'my-work',
      myWorkDate,
    ),
    queryFn: () => fetchDashboardMyWork(apiClient, myWorkDate || undefined),
    enabled: Boolean(session),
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
    enabled: Boolean(session),
  });

  const completionsQuery = useQuery({
    queryKey: protectedQueryKey(
      accountId,
      epochVersion,
      'dashboard',
      'completions',
    ),
    queryFn: () => fetchDashboardCompletions(apiClient),
    enabled: Boolean(session),
  });

  const privateQueriesQuery = useQuery({
    queryKey: protectedQueryKey(
      accountId,
      epochVersion,
      'dashboard',
      'private-queries',
    ),
    queryFn: () => fetchDashboardPrivateQueries(apiClient),
    enabled: Boolean(session),
  });

  const registrationsQuery = useQuery({
    queryKey: protectedQueryKey(
      accountId,
      epochVersion,
      'dashboard',
      'registrations',
    ),
    queryFn: () => fetchDashboardRegistrations(apiClient),
    enabled: Boolean(session && isAdminOrHead),
  });

  const employeesQuery = useQuery({
    queryKey: protectedQueryKey(
      accountId,
      epochVersion,
      'dashboard',
      'employees',
    ),
    queryFn: () => fetchDashboardEmployees(apiClient),
    enabled: Boolean(session && isAdminOrHead),
  });

  const assignedToMeQuery = useQuery({
    queryKey: protectedQueryKey(
      accountId,
      epochVersion,
      'dashboard',
      'recent-assigned-to-me',
    ),
    queryFn: () => fetchDashboardRecentTasks(apiClient, 'assigned-to-me', 5),
    enabled: Boolean(session && isHeadOrHod),
  });

  const assignedByMeQuery = useQuery({
    queryKey: protectedQueryKey(
      accountId,
      epochVersion,
      'dashboard',
      'recent-assigned-by-me',
    ),
    queryFn: () => fetchDashboardRecentTasks(apiClient, 'assigned-by-me', 5),
    enabled: Boolean(session && isHeadOrHod),
  });

  const recentGeneralQuery = useQuery({
    queryKey: protectedQueryKey(
      accountId,
      epochVersion,
      'dashboard',
      'recent-general',
    ),
    queryFn: () => fetchDashboardRecentTasks(apiClient, 'general', 5),
    enabled: Boolean(session && !isHeadOrHod),
  });

  const activitiesQuery = useQuery({
    queryKey: protectedQueryKey(
      accountId,
      epochVersion,
      'dashboard',
      'recent-activities',
    ),
    queryFn: () => fetchDashboardRecentActivities(apiClient),
    enabled: Boolean(session),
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
    enabled: Boolean(session),
  });

  const workloadQuery = useQuery({
    queryKey: protectedQueryKey(accountId, epochVersion, 'workload', 'list'),
    queryFn: () => fetchWorkloadList(apiClient),
    enabled: Boolean(session),
  });

  const individualWorkloadQuery = useQuery({
    queryKey: protectedQueryKey(
      accountId,
      epochVersion,
      'workload',
      'detail',
      selectedEmployeeId ?? 'none',
    ),
    queryFn: () => fetchIndividualWorkload(apiClient, selectedEmployeeId!),
    enabled: Boolean(session && selectedEmployeeId),
  });

  const headline = getRoleHeadline(role);
  const overview = overviewQuery.data;
  const actionRequired = actionRequiredQuery.data;
  const distributions = distributionsQuery.data;
  const taskAge = taskAgeQuery.data;
  const trends = trendsQuery.data;
  const completions = completionsQuery.data;
  const privateQueries = privateQueriesQuery.data;

  const maxStatusCount = Math.max(
    1,
    ...(distributions?.statusDistribution.map((s) => s.count) ?? [1]),
  );
  const maxAgeCount = Math.max(
    1,
    ...(taskAge?.buckets.map((b) => b.count) ?? [1]),
  );

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title={headline.title}
        description={headline.subtitle}
        actions={
          <div className="flex flex-wrap gap-2">
            {isManager ? (
              <Link
                href="/generate-task"
                className="inline-flex min-h-[36px] items-center rounded-[4px] bg-[#760009] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#991b1b]"
              >
                Generate Task
              </Link>
            ) : (
              <Link
                href="/my-tasks"
                className="inline-flex min-h-[36px] items-center rounded-[4px] bg-[#760009] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#991b1b]"
              >
                Open My Tasks
              </Link>
            )}
            <Link
              href="/task-log"
              className="inline-flex min-h-[36px] items-center rounded-[4px] border border-[#cbd5e1] bg-white px-3 py-1.5 text-xs font-medium text-[#1a1c1e] hover:bg-slate-50"
            >
              View Task Log
            </Link>
          </div>
        }
      />

      {/* Common Dashboard Filters (DASH-121 / CR-001) */}
      <section
        aria-label="Dashboard Filters"
        className="grid grid-cols-1 gap-3 rounded-[4px] border border-[#e2e2e2] bg-white p-4 sm:grid-cols-2 lg:grid-cols-12"
      >
        <div className="lg:col-span-4">
          <Input
            label="Entity Name"
            value={entityInput}
            onChange={(e) => setEntityInput(e.target.value)}
            placeholder="Filter by normalized Entity Name…"
          />
        </div>
        <div className="flex flex-col gap-1.5 lg:col-span-2">
          <label
            htmlFor="dash-priority"
            className="text-sm font-medium text-[#1a1c1e]"
          >
            Priority
          </label>
          <select
            id="dash-priority"
            value={priority}
            onChange={(e) =>
              setPriority((e.target.value as TaskPriority | '') ?? '')
            }
            className="min-h-[40px] rounded-[4px] border border-[#e2e2e2] bg-white px-3 py-2 text-sm text-[#1a1c1e]"
          >
            <option value="">All Priorities</option>
            <option value="NORMAL">Normal</option>
            <option value="URGENT">Urgent</option>
          </select>
        </div>
        <div className="flex flex-col gap-1.5 lg:col-span-2">
          <label
            htmlFor="dash-date-type"
            className="text-sm font-medium text-[#1a1c1e]"
          >
            Date Type
          </label>
          <select
            id="dash-date-type"
            value={dateType}
            onChange={(e) => setDateType(e.target.value as DashboardDateType)}
            className="min-h-[40px] rounded-[4px] border border-[#e2e2e2] bg-white px-3 py-2 text-sm text-[#1a1c1e]"
          >
            <option value="GENERATION_DATE">Generation Date</option>
            <option value="TASK_DATE">Task Date</option>
            <option value="SUBMISSION_DATE">Submission Date</option>
            {role === 'MEMBER' ? (
              <option value="APPROVAL_DATE">Approval Date</option>
            ) : null}
          </select>
        </div>
        <div className="flex flex-col gap-1.5 lg:col-span-2">
          <label
            htmlFor="dash-date-from"
            className="text-sm font-medium text-[#1a1c1e]"
          >
            From
          </label>
          <input
            id="dash-date-from"
            type="date"
            value={dateFrom}
            onChange={(e) => setDateFrom(e.target.value)}
            className="min-h-[40px] rounded-[4px] border border-[#e2e2e2] bg-white px-3 py-2 text-sm text-[#1a1c1e]"
          />
        </div>
        <div className="flex flex-col gap-1.5 lg:col-span-2">
          <label
            htmlFor="dash-date-to"
            className="text-sm font-medium text-[#1a1c1e]"
          >
            To
          </label>
          <div className="flex gap-1.5">
            <input
              id="dash-date-to"
              type="date"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
              className="min-h-[40px] w-full rounded-[4px] border border-[#e2e2e2] bg-white px-2.5 py-2 text-sm text-[#1a1c1e]"
            />
            {entityInput || priority || dateFrom || dateTo ? (
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setEntityInput('');
                  setPriority('');
                  setDateFrom('');
                  setDateTo('');
                }}
              >
                Reset
              </Button>
            ) : null}
          </div>
        </div>
      </section>

      {overviewQuery.isLoading ? (
        <LoadingState label="Loading role dashboard metrics…" rows={4} />
      ) : overviewQuery.error ? (
        <ErrorState
          title="Unable to load dashboard overview"
          message={overviewQuery.error.message}
          onRetry={() => void overviewQuery.refetch()}
        />
      ) : overview ? (
        <section
          aria-label="Task Overview Metrics"
          className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6"
        >
          <div className="rounded-[4px] border border-[#e2e2e2] bg-white p-4">
            <div className="text-xs font-medium text-[#64748b]">
              {isManager ? 'Total Active Tasks' : 'Total Authorized Tasks'}
            </div>
            <div className="mt-1 text-2xl font-bold text-[#1a1c1e] tabular-nums">
              {overview.totalTasks}
            </div>
          </div>
          <div className="rounded-[4px] border border-[#e2e2e2] bg-white p-4">
            <div className="text-xs font-medium text-[#64748b]">Assigned</div>
            <div className="mt-1 text-2xl font-bold text-[#64748b] tabular-nums">
              {overview.statusCounts.assigned}
            </div>
          </div>
          <div className="rounded-[4px] border border-[#e2e2e2] bg-white p-4">
            <div className="text-xs font-medium text-[#64748b]">
              In Progress
            </div>
            <div className="mt-1 text-2xl font-bold text-[#2563eb] tabular-nums">
              {overview.statusCounts.inProgress}
            </div>
          </div>
          <div className="rounded-[4px] border border-[#e2e2e2] bg-white p-4">
            <div className="text-xs font-medium text-[#64748b]">
              Under Review
            </div>
            <div className="mt-1 text-2xl font-bold text-[#a16207] tabular-nums">
              {overview.statusCounts.underReview}
            </div>
          </div>
          <div className="rounded-[4px] border border-[#e2e2e2] bg-white p-4">
            <div className="text-xs font-medium text-[#64748b]">Reopened</div>
            <div className="mt-1 text-2xl font-bold text-[#9333ea] tabular-nums">
              {overview.statusCounts.reopened}
            </div>
          </div>
          {role === 'MEMBER' &&
          overview.statusCounts.completed !== undefined ? (
            <div className="rounded-[4px] border border-[#e2e2e2] bg-white p-4">
              <div className="text-xs font-medium text-[#64748b]">
                Completed Tasks
              </div>
              <div className="mt-1 text-2xl font-bold text-[#15803d] tabular-nums">
                {overview.statusCounts.completed}
              </div>
            </div>
          ) : (
            <div className="rounded-[4px] border border-[#e2e2e2] bg-white p-4">
              <div className="text-xs font-medium text-[#64748b]">
                Urgent Active
              </div>
              <div className="mt-1 text-2xl font-bold text-[#760009] tabular-nums">
                {overview.priorityCounts.urgent}
              </div>
            </div>
          )}
        </section>
      ) : null}

      {/* CR-001 §§19-20: Head & HOD Recently Assigned to Me & Recently Assigned by Me */}
      {isHeadOrHod ? (
        <section
          aria-label="Recent Assignment Queues"
          className="dashboard-panel grid grid-cols-1 gap-4 lg:grid-cols-2"
        >
          <div className="flex flex-col gap-3 rounded-[4px] border border-[#e2e2e2] bg-white p-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-base font-semibold text-[#1a1c1e]">
                Recently Assigned to Me
              </h2>
              <Link
                href="/my-tasks"
                className="text-xs font-medium text-[#1d4ed8] hover:underline"
              >
                View All →
              </Link>
            </div>
            {assignedToMeQuery.data?.items.length ? (
              <ul className="flex flex-col gap-2">
                {assignedToMeQuery.data.items.map((item) => (
                  <RecentTaskCard key={item.id} item={item} />
                ))}
              </ul>
            ) : (
              <EmptyState
                title="No personal active tasks"
                description="Tasks currently assigned to you appear here."
              />
            )}
          </div>

          <div className="flex flex-col gap-3 rounded-[4px] border border-[#e2e2e2] bg-white p-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-base font-semibold text-[#1a1c1e]">
                Recently Assigned by Me
              </h2>
              <Link
                href="/task-log"
                className="text-xs font-medium text-[#1d4ed8] hover:underline"
              >
                View All →
              </Link>
            </div>
            {assignedByMeQuery.data?.items.length ? (
              <ul className="flex flex-col gap-2">
                {assignedByMeQuery.data.items.map((item) => (
                  <RecentTaskCard key={item.id} item={item} />
                ))}
              </ul>
            ) : (
              <EmptyState
                title="No tasks currently managed by you"
                description="Active tasks you assign or inherit appear here."
              />
            )}
          </div>
        </section>
      ) : null}

      {/* Action Required */}
      {actionRequired ? (
        <section
          aria-label="Action Required"
          className="dashboard-panel flex flex-col gap-3 rounded-[4px] border border-[#e2e2e2] bg-white p-4"
        >
          <h2 className="text-base font-semibold text-[#1a1c1e]">
            Action Required
          </h2>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            {role !== 'ADMIN' ? (
              <div className="rounded-[4px] border border-[#e2e2e2] bg-[#f9f9f9] p-3">
                <div className="text-xs text-[#64748b]">Newly Assigned</div>
                <div className="text-lg font-bold text-[#1a1c1e] tabular-nums">
                  {actionRequired.newlyAssignedPersonalCount}
                </div>
              </div>
            ) : null}
            <div className="rounded-[4px] border border-[#e2e2e2] bg-[#f9f9f9] p-3">
              <div className="text-xs text-[#64748b]">Urgent Unfinished</div>
              <div className="text-lg font-bold text-[#760009] tabular-nums">
                {actionRequired.urgentUnfinishedCount}
              </div>
            </div>
            {role !== 'ADMIN' ? (
              <div className="rounded-[4px] border border-[#e2e2e2] bg-[#f9f9f9] p-3">
                <div className="text-xs text-[#64748b]">Reopened to Me</div>
                <div className="text-lg font-bold text-[#9333ea] tabular-nums">
                  {actionRequired.personallyReopenedCount}
                </div>
              </div>
            ) : null}
            {isManager ? (
              <div className="rounded-[4px] border border-[#e2e2e2] bg-[#f9f9f9] p-3">
                <div className="text-xs text-[#64748b]">
                  Approvals Awaiting Me
                </div>
                <div className="text-lg font-bold text-[#a16207] tabular-nums">
                  {actionRequired.completionApprovalsAwaitingMeCount}
                </div>
              </div>
            ) : null}
            {actionRequired.pendingRegistrationsCount !== undefined ? (
              <div className="rounded-[4px] border border-[#e2e2e2] bg-[#f9f9f9] p-3">
                <div className="text-xs text-[#64748b]">
                  Pending Registrations
                </div>
                <div className="text-lg font-bold text-[#1d4ed8] tabular-nums">
                  {actionRequired.pendingRegistrationsCount}
                </div>
              </div>
            ) : null}
            <div className="rounded-[4px] border border-[#e2e2e2] bg-[#f9f9f9] p-3">
              <div className="text-xs text-[#64748b]">
                Queries Awaiting Reply
              </div>
              <div className="text-lg font-bold text-[#1a1c1e] tabular-nums">
                {actionRequired.privateQueriesAwaitingReplyCount}
              </div>
            </div>
            {isManager ? (
              <div className="rounded-[4px] border border-[#e2e2e2] bg-[#f9f9f9] p-3">
                <div className="text-xs text-[#64748b]">Unassigned Tasks</div>
                <div className="text-lg font-bold text-[#1a1c1e] tabular-nums">
                  {actionRequired.unassignedTasksCount}
                </div>
              </div>
            ) : null}
          </div>
        </section>
      ) : null}

      {/* Distributions & Task Age */}
      <section
        aria-label="Distributions and Task Age"
        className="dashboard-panel grid grid-cols-1 gap-4 lg:grid-cols-2"
      >
        <div className="rounded-[4px] border border-[#e2e2e2] bg-white p-4">
          <h2 className="mb-3 text-base font-semibold text-[#1a1c1e]">
            Status &amp; Priority Distribution
          </h2>
          {distributions ? (
            <figure className="flex flex-col gap-3">
              <figcaption className="text-xs text-[#64748b]">
                {isManager
                  ? 'Distribution across active unfinished tasks only.'
                  : 'Personal task distribution across active and completed work.'}
              </figcaption>
              <div className="flex flex-col gap-2">
                {distributions.statusDistribution.map((entry) => (
                  <div key={entry.key} className="flex flex-col gap-1 text-xs">
                    <div className="flex justify-between">
                      <span className="font-medium text-[#1a1c1e]">
                        {entry.label}
                      </span>
                      <span className="font-semibold tabular-nums">
                        {entry.count}
                      </span>
                    </div>
                    <div
                      aria-hidden="true"
                      className="h-2.5 w-full overflow-hidden rounded-[2px] bg-[#f1f5f9]"
                    >
                      <div
                        className="h-full bg-[#1d4ed8]"
                        style={{
                          width: `${Math.round((entry.count / maxStatusCount) * 100)}%`,
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>
              <div className="flex flex-wrap gap-2 pt-2">
                {distributions.priorityDistribution.map((p) => (
                  <Badge
                    key={p.key}
                    variant={p.key === 'URGENT' ? 'danger' : 'neutral'}
                  >
                    {p.label}: {p.count}
                  </Badge>
                ))}
              </div>
            </figure>
          ) : null}
        </div>

        <div className="rounded-[4px] border border-[#e2e2e2] bg-white p-4">
          <h2 className="mb-3 text-base font-semibold text-[#1a1c1e]">
            Unfinished Task Age
          </h2>
          {taskAge ? (
            <figure className="flex flex-col gap-3">
              <figcaption className="text-xs text-[#64748b]">
                {taskAge.note}
              </figcaption>
              <div className="flex flex-col gap-2">
                {taskAge.buckets.map((bucket) => (
                  <div
                    key={bucket.bucket}
                    className="flex flex-col gap-1 text-xs"
                  >
                    <div className="flex justify-between">
                      <span className="font-medium text-[#1a1c1e]">
                        {bucket.label}
                      </span>
                      <span className="font-semibold tabular-nums">
                        {bucket.count}
                      </span>
                    </div>
                    <div
                      aria-hidden="true"
                      className="h-2.5 w-full overflow-hidden rounded-[2px] bg-[#f1f5f9]"
                    >
                      <div
                        className="h-full bg-[#760009]"
                        style={{
                          width: `${Math.round((bucket.count / maxAgeCount) * 100)}%`,
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </figure>
          ) : null}
        </div>
      </section>

      {/* Generation Trends & Authorized Workload */}
      <section
        aria-label="Trends and Workload"
        className="dashboard-panel grid grid-cols-1 gap-4 lg:grid-cols-12"
      >
        <div className="rounded-[4px] border border-[#e2e2e2] bg-white p-4 lg:col-span-5">
          <div className="mb-3 flex items-center justify-between gap-2">
            <h2 className="text-base font-semibold text-[#1a1c1e]">
              {isManager
                ? 'Task Generation Trends'
                : 'Personal Activity Trends'}
            </h2>
            <div className="flex gap-1" role="group" aria-label="Granularity">
              {(['DAY', 'WEEK', 'MONTH'] as const).map((g) => (
                <button
                  key={g}
                  type="button"
                  onClick={() => setGranularity(g)}
                  className={`rounded-[4px] border px-2 py-1 text-xs font-medium ${
                    granularity === g
                      ? 'border-[#760009] bg-[#760009] text-white'
                      : 'border-[#e2e2e2] bg-white text-[#1a1c1e]'
                  }`}
                >
                  {g}
                </button>
              ))}
            </div>
          </div>
          {trends?.points.length ? (
            <table className="w-full text-left text-xs">
              <caption className="visually-hidden">
                Task generation trend points
              </caption>
              <thead className="border-b border-[#e2e2e2] text-[#64748b]">
                <tr>
                  <th scope="col" className="py-1.5">
                    Period
                  </th>
                  <th scope="col" className="py-1.5 text-right">
                    Generated
                  </th>
                  {role === 'MEMBER' ? (
                    <th scope="col" className="py-1.5 text-right">
                      Completed
                    </th>
                  ) : null}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#e2e2e2]">
                {trends.points.slice(-8).map((pt) => (
                  <tr key={pt.bucket}>
                    <td className="py-1.5 font-mono">{pt.bucket}</td>
                    <td className="py-1.5 text-right font-semibold tabular-nums">
                      {pt.generatedCount}
                    </td>
                    {role === 'MEMBER' ? (
                      <td className="py-1.5 text-right font-semibold text-[#15803d] tabular-nums">
                        {pt.completedCount ?? 0}
                      </td>
                    ) : null}
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <EmptyState
              title="No trend points in range"
              description="Adjust filters or generate new tasks."
            />
          )}
        </div>

        <div className="rounded-[4px] border border-[#e2e2e2] bg-white p-4 lg:col-span-7">
          <h2 className="mb-3 text-base font-semibold text-[#1a1c1e]">
            {role === 'MEMBER'
              ? 'My Personal Workload'
              : 'Authorized Employee Workload'}
          </h2>
          {workloadQuery.data?.items.length ? (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <caption className="visually-hidden">
                  Authorized employee workload distribution
                </caption>
                <thead className="border-b border-[#e2e2e2] text-[#64748b]">
                  <tr>
                    <th scope="col" className="py-2 pr-2">
                      Employee
                    </th>
                    <th scope="col" className="py-2 px-2">
                      Role
                    </th>
                    <th scope="col" className="py-2 px-2 text-right">
                      Unfinished
                    </th>
                    <th scope="col" className="py-2 px-2 text-right">
                      Urgent
                    </th>
                    <th scope="col" className="py-2 pl-2 text-right">
                      Details
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#e2e2e2]">
                  {workloadQuery.data.items.map((w) => (
                    <tr key={w.employeeId}>
                      <td className="py-2 pr-2 font-medium text-[#1a1c1e]">
                        {w.fullName}
                      </td>
                      <td className="py-2 px-2">
                        <Badge variant="neutral">{w.role}</Badge>
                      </td>
                      <td className="py-2 px-2 text-right font-semibold tabular-nums">
                        {w.unfinishedTasks}
                      </td>
                      <td className="py-2 px-2 text-right text-[#760009] tabular-nums">
                        {w.urgentUnfinished}
                      </td>
                      <td className="py-2 pl-2 text-right">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setSelectedEmployeeId(w.employeeId)}
                        >
                          Inspect
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <EmptyState
              title="No workload rows"
              description="Authorized employee workload items appear here."
            />
          )}
        </div>
      </section>

      {/* Operational Verification, My Work, Queries, Admin/Head Directory & Entities */}
      <section
        aria-label="Operational Queues and Entity Distribution"
        className="dashboard-panel grid grid-cols-1 gap-4 lg:grid-cols-3"
      >
        <div className="flex flex-col gap-3 rounded-[4px] border border-[#e2e2e2] bg-white p-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-base font-semibold text-[#1a1c1e]">
              My Work Schedule
            </h2>
            <input
              aria-label="Select Task Date"
              type="date"
              value={myWorkDate || (myWorkQuery.data?.selectedTaskDate ?? '')}
              onChange={(e) => setMyWorkDate(e.target.value)}
              className="rounded-[4px] border border-[#e2e2e2] px-2 py-1 text-xs"
            />
          </div>
          {myWorkQuery.data ? (
            <div className="grid grid-cols-2 gap-2 text-xs">
              <div className="rounded-[4px] bg-[#f9f9f9] p-2.5">
                <div className="text-[#64748b]">For Selected Date</div>
                <div className="text-base font-bold tabular-nums">
                  {myWorkQuery.data.forSelectedDateCount}
                </div>
              </div>
              <div className="rounded-[4px] bg-[#f9f9f9] p-2.5">
                <div className="text-[#64748b]">Awaiting Review</div>
                <div className="text-base font-bold tabular-nums">
                  {myWorkQuery.data.awaitingMyReviewCount}
                </div>
              </div>
            </div>
          ) : null}

          {completions ? (
            <div className="border-t border-[#e2e2e2] pt-3 text-xs">
              <div className="font-semibold text-[#1a1c1e]">
                Completion Verification Queue:{' '}
                {completions.pendingVerificationCount} pending
              </div>
              {role === 'MEMBER' &&
              completions.personalAcceptedTotal !== undefined ? (
                <div className="mt-1 text-[#64748b]">
                  Accepted: {completions.personalAcceptedTotal} · Rejected:{' '}
                  {completions.personalRejectedTotal ?? 0}
                </div>
              ) : null}
            </div>
          ) : null}

          {privateQueries ? (
            <div className="border-t border-[#e2e2e2] pt-3 text-xs">
              <div className="font-semibold text-[#1a1c1e]">
                Private Queries Overview
              </div>
              <div className="mt-1 text-[#64748b]">
                Open: {privateQueries.openQueries} · Resolved:{' '}
                {privateQueries.resolvedQueries} · Awaiting reply:{' '}
                {privateQueries.awaitingMyReply}
              </div>
            </div>
          ) : null}
        </div>

        <div className="flex flex-col gap-3 rounded-[4px] border border-[#e2e2e2] bg-white p-4">
          <h2 className="text-base font-semibold text-[#1a1c1e]">
            Top Entities (Entity Name)
          </h2>
          {entitiesQuery.data?.items.length ? (
            <ul className="flex flex-col gap-2 text-xs">
              {entitiesQuery.data.items.slice(0, 6).map((ent) => (
                <li
                  key={ent.entityName}
                  className="flex items-center justify-between rounded-[4px] bg-[#f9f9f9] px-3 py-2"
                >
                  <span className="font-semibold text-[#1a1c1e]">
                    {ent.entityName}
                  </span>
                  <span className="text-[#64748b] tabular-nums">
                    {ent.totalTasks} tasks ({ent.urgentCount} urgent)
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState
              title="No entity records"
              description="Tasks grouped by normalized Entity Name appear here."
            />
          )}
        </div>

        <div className="flex flex-col gap-3 rounded-[4px] border border-[#e2e2e2] bg-white p-4">
          {isAdminOrHead && registrationsQuery.data && employeesQuery.data ? (
            <>
              <h2 className="text-base font-semibold text-[#1a1c1e]">
                Registrations &amp; Active Employees
              </h2>
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div className="rounded-[4px] bg-[#f9f9f9] p-2.5">
                  <div className="text-[#64748b]">Pending Requests</div>
                  <div className="text-base font-bold text-[#1d4ed8] tabular-nums">
                    {registrationsQuery.data.pendingAttempts}
                  </div>
                </div>
                <div className="rounded-[4px] bg-[#f9f9f9] p-2.5">
                  <div className="text-[#64748b]">Active Employees</div>
                  <div className="text-base font-bold text-[#1a1c1e] tabular-nums">
                    {employeesQuery.data.totalActiveEmployees}
                  </div>
                </div>
              </div>
              <div className="text-xs text-[#64748b]">
                Head: {employeesQuery.data.roleDistribution.HEAD} · HOD:{' '}
                {employeesQuery.data.roleDistribution.HOD} · Member:{' '}
                {employeesQuery.data.roleDistribution.MEMBER}
              </div>
            </>
          ) : (
            <>
              <h2 className="text-base font-semibold text-[#1a1c1e]">
                Recent Activity Feed
              </h2>
              {activitiesQuery.data?.items.length ? (
                <ul className="flex flex-col gap-2 text-xs">
                  {activitiesQuery.data.items.slice(0, 5).map((act) => (
                    <li key={act.id} className="rounded-[4px] bg-[#f9f9f9] p-2">
                      <Link
                        href={`/tasks/${act.taskId}`}
                        className="font-medium text-[#1a1c1e] hover:text-[#760009] hover:underline"
                      >
                        {act.summary}
                      </Link>
                      <div className="mt-0.5 text-[11px] text-[#64748b]">
                        {formatTaskTimestamp(act.occurredAt)}
                      </div>
                    </li>
                  ))}
                </ul>
              ) : (
                <EmptyState
                  title="No recent activity"
                  description="Task, completion, and query updates appear here."
                />
              )}
            </>
          )}
        </div>
      </section>

      {!isHeadOrHod && recentGeneralQuery.data?.items.length ? (
        <section
          aria-label="Recent Tasks"
          className="dashboard-panel flex flex-col gap-3 rounded-[4px] border border-[#e2e2e2] bg-white p-4"
        >
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-[#1a1c1e]">
              Recent Tasks
            </h2>
            <Link
              href={role === 'MEMBER' ? '/my-tasks' : '/task-log'}
              className="text-xs font-medium text-[#1d4ed8] hover:underline"
            >
              View All →
            </Link>
          </div>
          <ul className="grid grid-cols-1 gap-2 lg:grid-cols-2">
            {recentGeneralQuery.data.items.map((item) => (
              <RecentTaskCard key={item.id} item={item} />
            ))}
          </ul>
        </section>
      ) : null}

      {/* Individual Workload Drill-Down Modal (WORK-02) */}
      {selectedEmployeeId ? (
        <section
          role="dialog"
          aria-modal="false"
          aria-label="Employee Workload Detail"
          className="rounded-[4px] border-2 border-[#760009] bg-white p-5"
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
                {individualWorkloadQuery.data.unfinishedTasks} unfinished active
                task(s)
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
                          className="font-semibold text-[#1a1c1e] hover:text-[#760009] hover:underline"
                        >
                          {t.entityName}
                        </Link>{' '}
                        · <span className="font-mono">{t.taskId}</span> ·{' '}
                        {t.title}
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
      ) : null}
    </div>
  );
}
