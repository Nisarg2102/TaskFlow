import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { EmployeeRole } from '@tasky/contracts';
import { RoleDashboardView } from './dashboard/role-dashboard-view';

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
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
            urgentCount: 1,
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

  it('renders Admin Organization Overview excluding completed analytics and Recently Assigned to Me, with Individual Workload drill-down', async () => {
    currentRole = 'ADMIN';
    mockDashboardEndpoints('ADMIN');

    renderWithQuery(<RoleDashboardView />);

    expect(await screen.findByText('Organization Overview')).toBeDefined();
    expect(await screen.findByText('Total Active Tasks')).toBeDefined();
    expect(screen.queryByText('Completed Tasks')).toBeNull();
    expect(screen.queryByText('Recently Assigned to Me')).toBeNull();
    expect(
      await screen.findByText(/Registrations & Active Employees/),
    ).toBeDefined();
    expect(
      await screen.findByText(/does not indicate overdue status/),
    ).toBeDefined();

    fireEvent.click(await screen.findByRole('button', { name: 'Inspect' }));
    const dialog = await screen.findByRole('dialog', {
      name: 'Employee Workload Detail',
    });
    expect(await within(dialog).findByText(/Monthly GST Filing/)).toBeDefined();
  });

  it('renders Head and HOD CR-001 Recently Assigned to Me and Recently Assigned by Me sections without completed analytics', async () => {
    currentRole = 'HEAD';
    mockDashboardEndpoints('HEAD');

    renderWithQuery(<RoleDashboardView />);

    expect(await screen.findByText('HOD (Head) Dashboard')).toBeDefined();
    expect(screen.getByText('Recently Assigned to Me')).toBeDefined();
    expect(screen.getByText('Recently Assigned by Me')).toBeDefined();
    expect(screen.queryByText('Completed Tasks')).toBeNull();

    cleanup();
    currentRole = 'HOD';
    mockDashboardEndpoints('HOD');

    renderWithQuery(<RoleDashboardView />);
    expect(await screen.findByText('HOD Dashboard')).toBeDefined();
    expect(screen.getByText('Recently Assigned to Me')).toBeDefined();
    expect(screen.getByText('Recently Assigned by Me')).toBeDefined();
    expect(screen.queryByText(/Registrations & Active Employees/)).toBeNull();
  });

  it('preserves personal Completed Tasks analytics on Member dashboard', async () => {
    currentRole = 'MEMBER';
    mockDashboardEndpoints('MEMBER');

    renderWithQuery(<RoleDashboardView />);

    expect(await screen.findByText('Your Task Queue')).toBeDefined();
    expect(await screen.findByText('Completed Tasks')).toBeDefined();
    expect(screen.getByText('Personal Activity Trends')).toBeDefined();
  });
});
