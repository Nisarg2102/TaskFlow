import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type {
  EmployeeDeletionPreview,
  EmployeeDetail,
  EmployeeListResponse,
  NotificationListResponse,
  NotificationSummary,
  RoleChangePreview,
  TaskDetail,
} from '@tasky/contracts';
import { NotificationBell } from './notifications/notification-bell';
import { NotificationsView } from './notifications/notifications-view';
import { EmployeeManagementView } from './employees/employee-management-view';
import { TaskDetailView } from './tasks/task-detail-view';

const mockRouterPush = vi.fn();

vi.mock('next/navigation', () => ({
  useRouter: () => ({
    push: mockRouterPush,
    replace: vi.fn(),
  }),
  usePathname: () => '/notifications',
}));

const mockApiClient = {
  get: vi.fn(),
  post: vi.fn(),
  patch: vi.fn(),
  delete: vi.fn(),
  csrfManager: {
    getToken: () => 'csrf-test-token',
  },
};

const mockSessionValue = {
  apiClient: mockApiClient,
  session: {
    accountId: '0195f000-0000-7000-8000-000000000001',
    employeeId: '0195f000-0000-7000-8000-000000000001',
    role: 'ADMIN' as const,
    sessionScope: 'EMPLOYEE' as const,
    fullName: 'Admin User',
    email: 'admin@tasky.local',
  },
  epochVersion: 1,
  reauthenticationRequired: false,
  setSession: vi.fn(),
  clearSession: vi.fn(),
  acknowledgeReauthentication: vi.fn(),
};

vi.mock('../providers/session-provider', () => ({
  useSession: () => mockSessionValue,
}));

function envelope<T>(data: T) {
  return {
    success: true as const,
    data,
    meta: { requestId: 'req-b04-test' },
  };
}

function renderWithQuery(ui: React.ReactElement) {
  const client = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
    },
  });
  return render(
    <QueryClientProvider client={client}>{ui}</QueryClientProvider>,
  );
}

describe('BATCH-04 Notification Centre, Employee Operations, and Task Deletion UI', () => {
  afterEach(() => {
    cleanup();
    vi.clearAllMocks();
  });

  it('renders NotificationBell unread count from summary API', async () => {
    const summary: NotificationSummary = {
      unreadCount: 4,
      totalCount: 9,
    };
    mockApiClient.get.mockResolvedValueOnce(envelope(summary));

    renderWithQuery(<NotificationBell />);

    await waitFor(() => {
      expect(screen.getByText('4')).toBeDefined();
    });
    expect(
      screen.getByRole('link', { name: 'Notifications 4 unread' }),
    ).toBeDefined();
  });

  it('renders NotificationsView filters, triggers Mark all as read, and opens Clear all confirmation', async () => {
    const summary: NotificationSummary = { unreadCount: 1, totalCount: 1 };
    const list: NotificationListResponse = {
      items: [
        {
          id: '0195f000-0000-7000-8000-000000000201',
          eventType: 'TASK_ASSIGNED',
          category: 'TASK_MANAGEMENT',
          title: 'New Task Assigned',
          summary: 'TASK-000012 for ACME CORP was assigned to you.',
          destinationType: 'TASK',
          affectedCount: 1,
          createdAt: '2026-12-09T10:00:00.000Z',
          readAt: null,
          isRead: false,
          hasAvailableDestination: true,
        },
      ],
      pagination: {
        limit: 20,
        nextCursor: null,
        hasMore: false,
      },
    };

    mockApiClient.get.mockImplementation(async (path: string) => {
      if (path === '/notifications/summary') return envelope(summary);
      if (path === '/notifications') return envelope(list);
      return envelope({});
    });
    mockApiClient.post.mockResolvedValue(
      envelope({
        updatedCount: 1,
      }),
    );

    renderWithQuery(<NotificationsView />);

    expect(await screen.findByText('New Task Assigned')).toBeDefined();
    expect(screen.getByText(/1 unread · 1 total/)).toBeDefined();

    fireEvent.click(screen.getByRole('button', { name: 'Mark all as read' }));
    await waitFor(() => {
      expect(mockApiClient.post).toHaveBeenCalledWith(
        '/notifications/read-all',
        undefined,
        expect.any(Object),
      );
    });

    fireEvent.click(screen.getByRole('button', { name: 'Clear all' }));
    expect(await screen.findByText('Clear All Notifications')).toBeDefined();
  });

  it('navigates Admin to /profile when opening an EMAIL_CHANGE notification', async () => {
    const summary: NotificationSummary = { unreadCount: 0, totalCount: 1 };
    const notificationId = '0195f000-0000-7000-8000-000000000202';
    const emailChangeRequestId = '0195f000-0000-7000-8000-000000000999';
    const list: NotificationListResponse = {
      items: [
        {
          id: notificationId,
          eventType: 'EMAIL_CHANGE_COMMITTED',
          category: 'ACCOUNT_SECURITY',
          title: 'Email Address Updated',
          summary:
            'Your account email address has been changed. Sign in with new@tasky.local.',
          destinationType: 'EMAIL_CHANGE',
          affectedCount: null,
          createdAt: '2026-12-09T10:00:00.000Z',
          readAt: '2026-12-09T10:01:00.000Z',
          isRead: true,
          hasAvailableDestination: true,
        },
      ],
      pagination: {
        limit: 20,
        nextCursor: null,
        hasMore: false,
      },
    };

    mockApiClient.get.mockImplementation(async (path: string) => {
      if (path === '/notifications/summary') return envelope(summary);
      if (path === '/notifications') return envelope(list);
      if (path === `/notifications/${notificationId}/destination`) {
        return envelope({
          available: true,
          type: 'EMAIL_CHANGE',
          resourceId: emailChangeRequestId,
        });
      }
      return envelope({});
    });

    renderWithQuery(<NotificationsView />);

    expect(await screen.findByText('Email Address Updated')).toBeDefined();
    fireEvent.click(screen.getByRole('button', { name: 'Open' }));

    await waitFor(() => {
      expect(mockRouterPush).toHaveBeenCalledWith('/profile');
    });
  });

  it('renders EmployeeManagementView role-change preview and deletion preview options', async () => {
    const directory: EmployeeListResponse = {
      items: [
        {
          id: '0195f000-0000-7000-8000-000000000010',
          fullName: 'HOD Alpha',
          email: 'hod.alpha@tasky.local',
          role: 'HOD',
          isSystemAccount: false,
          authenticationMethods: ['LOCAL'],
          activatedAt: '2026-12-01T09:00:00.000Z',
          version: '2',
        },
      ],
      pagination: {
        page: 1,
        pageSize: 25,
        totalItems: 1,
        totalPages: 1,
        hasNextPage: false,
        hasPreviousPage: false,
      },
    };

    const detail: EmployeeDetail = {
      ...directory.items[0]!,
      workload: {
        assigned: 0,
        inProgress: 0,
        underReview: 0,
        reopened: 0,
        activeTotal: 0,
        urgentCount: 0,
      },
      hasPendingEmailChange: false,
      availableActions: {
        editName: true,
        initiateEmailChange: true,
        changeRole: true,
        deleteEmployee: true,
      },
    };

    const rolePreview: RoleChangePreview = {
      currentRole: 'HOD',
      targetRole: 'MEMBER',
      canChange: true,
      unfinishedPersonallyAssignedCount: 0,
      assignerTransferCount: 0,
      employeeVersion: '2',
      previewToken: 'role-preview-tok-1234567890',
    };

    const deletionPreview: EmployeeDeletionPreview = {
      employeeId: detail.id,
      employeeRole: 'HOD',
      unfinishedPersonallyAssignedCount: 1,
      assignerTransferCount: 2,
      eligibleManagementSuccessors: [
        {
          id: '0195f000-0000-7000-8000-000000000020',
          fullName: 'Replacement HOD',
          role: 'HOD',
        },
      ],
      allowedDeletionModes: ['WITH_TRANSFER', 'WITHOUT_TRANSFER'],
      transferTasks: [
        {
          id: '0195f000-0000-7000-8000-000000000301',
          taskId: 'TASK-000031',
          title: 'Audit reconciliation',
          entityName: 'DELTA LOGISTICS',
          currentAssignerId: '0195f000-0000-7000-8000-000000000001',
          currentAssignerRole: 'ADMIN',
        },
      ],
      employeeVersion: '2',
      previewToken: 'delete-preview-tok-1234567890',
    };

    mockApiClient.get.mockImplementation(async (path: string) => {
      if (path === '/employees') return envelope(directory);
      if (path === `/employees/${detail.id}`) return envelope(detail);
      if (path.includes('/role-change-preview')) return envelope(rolePreview);
      if (path.includes('/deletion-preview')) return envelope(deletionPreview);
      if (path.includes('/deletion-candidates')) {
        return envelope({
          items: [
            {
              id: '0195f000-0000-7000-8000-000000000020',
              fullName: 'Replacement HOD',
              email: 'rep@tasky.local',
              role: 'HOD',
            },
          ],
          pagination: {
            page: 1,
            pageSize: 50,
            totalItems: 1,
            totalPages: 1,
            hasNextPage: false,
            hasPreviousPage: false,
          },
        });
      }
      return envelope(directory);
    });

    renderWithQuery(<EmployeeManagementView />);

    const viewBtn = await screen.findByRole('button', { name: 'View' });
    const scroll = vi.fn();
    const previousScroll = HTMLElement.prototype.scrollIntoView;
    HTMLElement.prototype.scrollIntoView = scroll;
    try {
      fireEvent.click(viewBtn);
      expect(await screen.findByText('Role modification')).toBeDefined();
      const details = screen.getByRole('region', { name: 'Employee details' });
      // The details render before the post-fetch focus effect runs.
      await waitFor(() => {
        expect(document.activeElement).toBe(details);
        expect(scroll).toHaveBeenCalledWith({ block: 'start' });
      });
    } finally {
      HTMLElement.prototype.scrollIntoView = previousScroll;
    }

    fireEvent.click(
      screen.getByRole('button', { name: 'Preview role change to Member' }),
    );
    expect(
      await screen.findByText(
        /Existing task management remains with the employee\./,
      ),
    ).toBeDefined();

    fireEvent.click(screen.getByRole('button', { name: 'Preview deletion' }));
    expect(await screen.findByText('DELTA LOGISTICS')).toBeDefined();
    expect(screen.getByLabelText('Management successor')).toBeDefined();
    expect(
      screen.getByRole('button', { name: 'Delete Employee Permanently' }),
    ).toHaveProperty('disabled', true);
    expect(screen.getByLabelText('Replacement employee for #31')).toBeDefined();
  });

  it('shows Delete Task action and ConfirmationDialog on eligible unfinished TaskDetailView', async () => {
    const taskDetail: TaskDetail = {
      id: '0195f000-0000-7000-8000-000000000401',
      taskId: 'TASK-000041',
      title: 'Quarterly Tax Prep',
      entityName: 'OMEGA MANUFACTURING',
      taskDate: '2026-12-09',
      description: 'Prepare quarterly return',
      priority: 'NORMAL',
      status: 'ASSIGNED',
      currentAssigner: {
        id: '0195f000-0000-7000-8000-000000000001',
        fullName: 'Admin User',
        role: 'ADMIN',
      },
      currentAssignee: {
        id: '0195f000-0000-7000-8000-000000000020',
        fullName: 'Member One',
        role: 'MEMBER',
      },
      isUnassigned: false,
      createdAt: '2026-12-09T09:00:00.000Z',
      assignedAt: '2026-12-09T09:00:00.000Z',
      assignerResponsibilitySince: '2026-12-09T09:00:00.000Z',
      lastModifiedAt: '2026-12-09T09:00:00.000Z',
      completedAt: null,
      version: '1',
      availableActions: {
        edit: true,
        reassign: true,
        delete: true,
        open: false,
        recover: false,
        submitCompletion: false,
        verifyCompletion: false,
        createQuery: false,
      },
      reassignmentHistory: [],
      assignmentRelationships: [],
      historicalCompletion: null,
    };

    mockApiClient.get.mockImplementation(async (path: string) => {
      if (path === `/tasks/${taskDetail.id}`) return envelope(taskDetail);
      if (path.endsWith('/completions')) {
        return envelope({ items: [] });
      }
      return envelope({
        items: [],
        pagination: { limit: 20, nextCursor: null, hasMore: false },
      });
    });

    renderWithQuery(<TaskDetailView taskId={taskDetail.id} />);

    const deleteBtn = await screen.findByRole('button', {
      name: 'Delete Task',
    });
    fireEvent.click(deleteBtn);

    expect(await screen.findByText('Delete Unfinished Task')).toBeDefined();
  });
});
