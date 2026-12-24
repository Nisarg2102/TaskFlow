import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { EmployeeRole, WorkloadItem } from '@tasky/contracts';
import {
  computeAgeDateRange,
  formatPercent,
  normalizeTrendSeries,
  packWorkloadBubbles,
} from './dashboard/charts/chart-theme';
import { RoleDashboardView } from './dashboard/role-dashboard-view';

if (typeof globalThis.ResizeObserver === 'undefined') {
  globalThis.ResizeObserver = class {
    observe() {}
    unobserve() {}
    disconnect() {}
  } as unknown as typeof ResizeObserver;
}

const mockPush = vi.fn();

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: mockPush, replace: vi.fn() }),
  usePathname: () => '/dashboard',
}));

const mockApiClient = {
  get: vi.fn(),
  post: vi.fn(),
  patch: vi.fn(),
  delete: vi.fn(),
  csrfManager: { getToken: () => 'csrf-b05' },
};

let currentRole: EmployeeRole = 'ADMIN';

vi.mock('../providers/session-provider', () => ({
  useSession: () => ({
    apiClient: mockApiClient,
    session: {
      accountId: '0195f000-0000-7000-8000-000000000001',
      employeeId: '0195f000-0000-7000-8000-000000000001',
      role: currentRole,
      sessionScope: 'EMPLOYEE' as const,
      fullName: `${currentRole} User`,
      email: `${currentRole.toLowerCase()}@tasky.local`,
    },
    epochVersion: 1,
    reauthenticationRequired: false,
    setSession: vi.fn(),
    clearSession: vi.fn(),
    acknowledgeReauthentication: vi.fn(),
  }),
}));

function envelope<T>(data: T) {
  return {
    success: true as const,
    data,
    meta: { requestId: 'req-b05-ui' },
  };
}

function renderWithQuery(ui: React.ReactElement) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={client}>{ui}</QueryClientProvider>,
  );
}

function mockDashboardEndpoints(role: EmployeeRole) {
  const isMember = role === 'MEMBER';
  const isAdminOrHead = role === 'ADMIN' || role === 'HEAD';

  mockApiClient.get.mockImplementation(async (path: string) => {
    if (path === '/dashboard/overview') {
      return envelope({
        role,
        totalTasks: isMember ? 9 : 6,
        unfinishedTasks: 6,
        statusCounts: {
          assigned: 2,
          inProgress: 2,
          underReview: 1,
          reopened: 1,
          ...(isMember ? { completed: 3 } : {}),
        },
        priorityCounts: { normal: 4, urgent: 2 },
        ...(role !== 'ADMIN' ? { assignedToMeCount: 3 } : {}),
        ...(role !== 'MEMBER' ? { managedByMeCount: 4 } : {}),
        unassignedCount: 1,
      });
    }
    if (path === '/dashboard/action-required') {
      return envelope({
        newlyAssignedPersonalCount: role === 'ADMIN' ? 0 : 2,
        urgentUnfinishedCount: 2,
        personallyReopenedCount: 1,
        completionApprovalsAwaitingMeCount: isMember ? 0 : 1,
        ...(isAdminOrHead ? { pendingRegistrationsCount: 2 } : {}),
        privateQueriesAwaitingReplyCount: 1,
        unassignedTasksCount: isMember ? 0 : 1,
      });
    }
    if (path === '/dashboard/distributions') {
      return envelope({
        statusDistribution: [
          { key: 'ASSIGNED', label: 'Assigned', count: 2 },
          { key: 'IN_PROGRESS', label: 'In Progress', count: 2 },
          { key: 'UNDER_REVIEW', label: 'Under Review', count: 1 },
          { key: 'REOPENED', label: 'Reopened', count: 1 },
          ...(isMember
            ? [{ key: 'COMPLETED', label: 'Completed', count: 3 }]
            : []),
        ],
        priorityDistribution: [
          { key: 'NORMAL', label: 'Normal', count: 4 },
          { key: 'URGENT', label: 'Urgent', count: 2 },
        ],
        statusPriorityDistribution: [
          { key: 'ASSIGNED', label: 'Assigned', normal: 2, urgent: 0 },
          { key: 'IN_PROGRESS', label: 'In Progress', normal: 1, urgent: 1 },
          { key: 'UNDER_REVIEW', label: 'Under Review', normal: 1, urgent: 0 },
          { key: 'REOPENED', label: 'Reopened', normal: 0, urgent: 1 },
        ],
      });
    }
    if (path === '/dashboard/trends') {
      return envelope({
        granularity: 'DAY',
        points: [
          {
            bucket: '2026-12-09',
            generatedCount: 6,
            ...(isMember ? { completedCount: 3 } : {}),
          },
        ],
      });
    }
    if (path === '/dashboard/my-work') {
      return envelope({
        selectedTaskDate: '2026-12-09',
        forSelectedDateCount: 2,
        personallyAssignedUnfinishedCount: 3,
        managedByMeUnfinishedCount: isMember ? 0 : 4,
        awaitingMyReviewCount: isMember ? 0 : 1,
        myPendingSubmissionsCount: 1,
      });
    }
    if (path === '/dashboard/task-age') {
      return envelope({
        buckets: [
          { bucket: '0-2', label: '0 to 2 days', count: 4 },
          { bucket: '3-7', label: '3 to 7 days', count: 2 },
          { bucket: '8-15', label: '8 to 15 days', count: 0 },
          { bucket: '16-30', label: '16 to 30 days', count: 0 },
          { bucket: '30+', label: 'More than 30 days', count: 0 },
        ],
        totalUnfinished: 6,
        note: 'Age is calculated from task generation date and does not indicate overdue status.',
      });
    }
    if (path === '/dashboard/completions') {
      return envelope({
        pendingVerificationCount: 1,
        pendingVerificationItems: [],
        ...(isMember
          ? {
              personalAcceptedTotal: 3,
              personalRejectedTotal: 1,
              personalPendingTotal: 0,
            }
          : {}),
      });
    }
    if (path === '/dashboard/private-queries') {
      return envelope({
        queriesRaised: 1,
        queriesReceived: 1,
        openQueries: 1,
        resolvedQueries: 1,
        awaitingMyReply: 1,
      });
    }
    if (path === '/dashboard/registrations') {
      return envelope({
        pendingAttempts: 2,
        approvedAttempts: 5,
        rejectedAttempts: 1,
        totalAttempts: 8,
      });
    }
    if (path === '/dashboard/employees') {
      return envelope({
        totalActiveEmployees: 6,
        roleDistribution: { ADMIN: 1, HEAD: 1, HOD: 2, MEMBER: 2 },
      });
    }
    if (path === '/dashboard/recent-tasks') {
      return envelope({
        scope: 'general',
        items: [
          {
            id: '0195f000-0000-7000-8000-000000000501',
            taskId: 'TASK-000051',
            entityName: 'ACME INFRASTRUCTURE',
            title: 'Monthly GST Filing',
            assignedByName: 'Head User',
            assigneeName: 'Member One',
            isUnassigned: false,
            taskDate: '2026-12-09',
            relevantTimestamp: '2026-12-09T10:00:00.000Z',
            priority: 'URGENT',
            status: 'ASSIGNED',
          },
        ],
      });
    }
    if (path === '/dashboard/recent-activities') {
      return envelope({ items: [] });
    }
    if (path === '/dashboard/entities') {
      return envelope({
        items: [
          {
            entityName: 'ACME INFRASTRUCTURE',
            totalTasks: 3,
            unfinishedTasks: 3,
            normalCount: 2,
            urgentCount: 1,
            assignedCount: 1,
            inProgressCount: 1,
            underReviewCount: 1,
            reopenedCount: 0,
          },
        ],
      });
    }
    if (path === '/workload') {
      return envelope({
        items: [
          {
            employeeId: '0195f000-0000-7000-8000-000000000010',
            fullName: 'Member One',
            email: 'member1@tasky.local',
            role: 'MEMBER',
            totalTasks: 3,
            unfinishedTasks: 3,
            assigned: 1,
            inProgress: 1,
            underReview: 1,
            reopened: 0,
            urgentUnfinished: 1,
          },
          ...(isMember
            ? []
            : [
                {
                  employeeId: '0195f000-0000-7000-8000-000000000011',
                  fullName: 'Member Zero',
                  email: 'member0@tasky.local',
                  role: 'MEMBER' as const,
                  totalTasks: 0,
                  unfinishedTasks: 0,
                  assigned: 0,
                  inProgress: 0,
                  underReview: 0,
                  reopened: 0,
                  urgentUnfinished: 0,
                },
              ]),
        ],
      });
    }
    if (path === '/workload/0195f000-0000-7000-8000-000000000010') {
      return envelope({
        employeeId: '0195f000-0000-7000-8000-000000000010',
        fullName: 'Member One',
        email: 'member1@tasky.local',
        role: 'MEMBER',
        totalTasks: 3,
        unfinishedTasks: 3,
        assigned: 1,
        inProgress: 1,
        underReview: 1,
        reopened: 0,
        urgentUnfinished: 1,
        activeTasks: [
          {
            id: '0195f000-0000-7000-8000-000000000501',
            taskId: 'TASK-000051',
            entityName: 'ACME INFRASTRUCTURE',
            title: 'Monthly GST Filing',
            priority: 'URGENT',
            status: 'ASSIGNED',
            taskDate: '2026-12-09',
            currentAssignerName: 'Head User',
          },
        ],
      });
    }
    return envelope({});
  });
}

describe('BATCH-05 Role Dashboards and CR-001 UI/UX', () => {
  afterEach(() => {
    cleanup();
    vi.clearAllMocks();
  });

  it('renders Admin Organization Overview tab by default, switches to Analytics and Workload tabs while preserving filters, and opens Individual Workload drill-down', async () => {
    currentRole = 'ADMIN';
    mockDashboardEndpoints('ADMIN');

    renderWithQuery(<RoleDashboardView />);

    expect(await screen.findByText('Organization Overview')).toBeDefined();
    expect(await screen.findByText('Total Active Tasks')).toBeDefined();
    expect(screen.queryByText('Completed Tasks')).toBeNull();
    expect(screen.queryByText('Recently Assigned to Me')).toBeNull();
    expect(await screen.findByText('Registration Requests')).toBeDefined();
    expect(screen.queryByText(/Registrations & Active Employees/)).toBeNull();

    // Persistent filter value preserved across tabs
    const entityFilter = screen.getByLabelText(
      'Search tasks, entities or people',
    ) as HTMLInputElement;
    fireEvent.change(entityFilter, { target: { value: 'ACME' } });
    expect(entityFilter.value).toBe('ACME');

    // Switch to Analytics tab (all 6 charts)
    const analyticsTab = screen.getByRole('tab', { name: 'Analytics' });
    fireEvent.click(analyticsTab);
    expect(analyticsTab.getAttribute('aria-selected')).toBe('true');
    expect(
      await screen.findByText(/does not indicate overdue status/),
    ).toBeDefined();
    expect(screen.getByText('Task Generation Trends')).toBeDefined();
    expect(screen.getByText('Active Tasks')).toBeDefined();
    expect(screen.getByText('Task Priority Distribution')).toBeDefined();
    expect(screen.getByText('Entity-wise Task Distribution')).toBeDefined();
    expect(screen.getByText('Task Status vs Priority')).toBeDefined();
    expect(
      (
        screen.getByLabelText(
          'Search tasks, entities or people',
        ) as HTMLInputElement
      ).value,
    ).toBe('ACME');

    // Keyboard navigation from Analytics -> Workload
    fireEvent.keyDown(analyticsTab, { key: 'ArrowRight' });
    const workloadTab = screen.getByRole('tab', { name: 'Workload' });
    expect(workloadTab.getAttribute('aria-selected')).toBe('true');
    expect(await screen.findByText('Employee Workload')).toBeDefined();
    expect(screen.getByText('Employee Workload Ranking')).toBeDefined();
    expect(await screen.findByText(/Zero Active Assignments/)).toBeDefined();

    // Wait for the debounced search before selecting a row from the refreshed list.
    await waitFor(() =>
      expect(mockApiClient.get).toHaveBeenCalledWith(
        '/workload',
        expect.objectContaining({
          query: expect.objectContaining({ search: 'ACME' }),
        }),
      ),
    );
    const inspectButtons = await screen.findAllByRole('button', {
      name: 'Inspect',
    });
    fireEvent.click(inspectButtons[0]!);
    const dialog = await screen.findByRole('dialog', {
      name: 'Employee Workload Detail',
    });
    expect(await within(dialog).findByText(/Monthly GST Filing/)).toBeDefined();
    for (const path of [
      '/workload',
      '/workload/0195f000-0000-7000-8000-000000000010',
    ]) {
      expect(mockApiClient.get).toHaveBeenCalledWith(
        path,
        expect.objectContaining({
          query: expect.objectContaining({ ownership: undefined }),
        }),
      );
    }
  });

  it('renders Head and HOD CR-001 Recently Assigned to Me and Recently Assigned by Me sections on Overview tab', async () => {
    currentRole = 'HEAD';
    mockDashboardEndpoints('HEAD');

    renderWithQuery(<RoleDashboardView />);

    expect(await screen.findByText('HOD (Head) Dashboard')).toBeDefined();
    expect(await screen.findByText('Registration Requests')).toBeDefined();
    expect(screen.queryByText(/Registrations & Active Employees/)).toBeNull();
    expect(await screen.findByText('Recently Assigned to Me')).toBeDefined();
    expect(screen.getByText('Recently Assigned by Me')).toBeDefined();
    expect(screen.getByRole('tab', { name: 'Workload' })).toBeDefined();
    expect(screen.queryByText('Completed Tasks')).toBeNull();

    cleanup();
    currentRole = 'HOD';
    mockDashboardEndpoints('HOD');

    renderWithQuery(<RoleDashboardView />);
    expect(await screen.findByText('HOD Dashboard')).toBeDefined();
    expect(await screen.findByText('Recently Assigned to Me')).toBeDefined();
    expect(screen.getByText('Recently Assigned by Me')).toBeDefined();
    expect(screen.queryByText(/Registrations & Active Employees/)).toBeNull();
  });

  it('moves personal workload into a Member-only tab without exposing employee rankings', async () => {
    currentRole = 'MEMBER';
    mockDashboardEndpoints('MEMBER');

    renderWithQuery(<RoleDashboardView />);

    expect(await screen.findByText('Your Task Queue')).toBeDefined();
    expect(screen.queryByText('My Personal Workload')).toBeNull();
    fireEvent.click(screen.getByRole('tab', { name: 'My Workload' }));
    expect(await screen.findByText('Completed Tasks')).toBeDefined();
    expect(await screen.findByText('Task Priority Distribution')).toBeDefined();
    expect(screen.getByText('Active Tasks')).toBeDefined();
    expect(screen.queryByText('Employee Workload Ranking')).toBeNull();
    expect(screen.getByText('My Personal Workload')).toBeDefined();
    expect(screen.queryByRole('tab', { name: 'Workload' })).toBeNull();

    fireEvent.click(screen.getByRole('tab', { name: 'Analytics' }));
    expect(await screen.findByText('Personal Activity Trends')).toBeDefined();
    expect(screen.queryByText('Employee Workload Ranking')).toBeNull();
  });

  it('computes safe percentages, trend zero-gap fill, IST age bounds, and non-overlapping packed bubbles for 45 employees', () => {
    expect(formatPercent(0, 0)).toBe('0%');
    expect(formatPercent(1, 3)).toBe('33.3%');

    const trend = normalizeTrendSeries(
      [
        { bucket: '2026-12-07', generatedCount: 2 },
        { bucket: '2026-12-09', generatedCount: 5 },
      ],
      'DAY',
      false,
    );
    expect(trend.totalGenerated).toBe(7);
    expect(trend.peakGenerated).toBe(5);
    expect(trend.series.map((s) => s.bucket)).toEqual([
      '2026-12-07',
      '2026-12-08',
      '2026-12-09',
    ]);
    expect(trend.series[1]?.generatedCount).toBe(0);

    expect(computeAgeDateRange('0-2', '2026-12-10')).toEqual({
      dateFrom: '2026-12-08',
      dateTo: '2026-12-10',
    });
    expect(computeAgeDateRange('30+', '2026-12-10')).toEqual({
      dateTo: '2026-11-09',
    });

    const largeTeam: WorkloadItem[] = Array.from({ length: 45 }, (_, idx) => ({
      employeeId: `0195f000-0000-7000-8000-${String(idx + 1).padStart(12, '0')}`,
      fullName: `Employee ${String(idx + 1).padStart(2, '0')}`,
      email: `emp${idx + 1}@tasky.local`,
      role: idx % 5 === 0 ? 'HOD' : 'MEMBER',
      totalTasks: (idx % 9) + 1,
      unfinishedTasks: (idx % 9) + 1,
      assigned: 1,
      inProgress: idx % 4,
      underReview: 0,
      reopened: idx % 2,
      urgentUnfinished: idx % 3,
    }));

    const bubbles = packWorkloadBubbles(largeTeam, 520, 260);
    expect(bubbles).toHaveLength(45);
    for (let i = 0; i < bubbles.length; i += 1) {
      const a = bubbles[i]!;
      expect(a.x - a.r).toBeGreaterThanOrEqual(0);
      expect(a.x + a.r).toBeLessThanOrEqual(520);
      expect(a.y - a.r).toBeGreaterThanOrEqual(0);
      expect(a.y + a.r).toBeLessThanOrEqual(260);
      for (let j = i + 1; j < bubbles.length; j += 1) {
        const b = bubbles[j]!;
        const dist = Math.hypot(a.x - b.x, a.y - b.y);
        expect(dist + 0.5).toBeGreaterThanOrEqual(a.r + b.r);
      }
    }
  });
});
