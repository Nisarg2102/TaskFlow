import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { TaskDetail, TaskResource } from '@tasky/contracts';
import { GenerateTaskForm } from './tasks/generate-task-form';
import { MyTasksView } from './tasks/my-tasks-view';
import { TaskLogView } from './tasks/task-log-view';
import { TaskDetailView } from './tasks/task-detail-view';

vi.mock('next/navigation', () => ({
  useRouter: () => ({
    push: vi.fn(),
    replace: vi.fn(),
  }),
  usePathname: () => '/task-log',
}));

const mockSessionValue = {
  apiClient: {
    get: vi.fn(),
    post: vi.fn(),
    patch: vi.fn(),
    csrfManager: {
      getToken: () => 'csrf-test-token',
    },
  },
  session: {
    accountId: '0195f000-0000-7000-8000-000000000001',
    employeeId: '0195f000-0000-7000-8000-000000000001',
    role: 'HEAD' as const,
    sessionScope: 'EMPLOYEE' as const,
    fullName: 'Head User',
    email: 'head@tasky.local',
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

const sampleTask: TaskResource = {
  id: '0195f000-0000-7000-8000-000000000101',
  taskId: 'TASK-000001',
  title: 'Statutory Return Review',
  entityName: 'ACME INDUSTRIES',
  taskDate: '2026-12-09',
  description: 'Review filing documents before submission.',
  priority: 'URGENT',
  status: 'ASSIGNED',
  currentAssigner: {
    id: '0195f000-0000-7000-8000-000000000002',
    fullName: 'Admin User',
    role: 'ADMIN',
  },
  currentAssignee: {
    id: '0195f000-0000-7000-8000-000000000001',
    fullName: 'Head User',
    role: 'HEAD',
  },
  isUnassigned: false,
  createdAt: '2026-12-09T09:00:00.000Z',
  assignedAt: '2026-12-09T09:00:00.000Z',
  assignerResponsibilitySince: '2026-12-09T09:00:00.000Z',
  lastModifiedAt: '2026-12-09T09:00:00.000Z',
  completedAt: null,
  version: '1',
  availableActions: {
    edit: false,
    reassign: false,
    delete: false,
    open: true,
    recover: false,
    submitCompletion: false,
    verifyCompletion: false,
    createQuery: false,
  },
};

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe('BATCH-03 Frontend Task Components', () => {
  it('renders Generate Task with Entity Name (never Company Name) and live normalization preview', async () => {
    mockSessionValue.apiClient.get.mockResolvedValue({
      success: true,
      data: {
        items: [
          {
            id: '0195f000-0000-7000-8000-000000000010',
            fullName: 'Member One',
            email: 'member1@tasky.local',
            role: 'MEMBER',
          },
        ],
        pagination: { page: 1, pageSize: 100, totalItems: 1, totalPages: 1 },
      },
      meta: { requestId: 'req-1' },
    });

    renderWithQuery(<GenerateTaskForm />);

    expect(screen.getByLabelText(/Entity Name/i)).toBeTruthy();
    expect(screen.queryByText(/Company Name/i)).toBeNull();

    const entityInput = screen.getByLabelText(/Entity Name/i);
    fireEvent.change(entityInput, {
      target: { value: '  abc   enterprises  ' },
    });
    expect(
      screen.getByText(/Normalized Entity Name: ABC ENTERPRISES/i),
    ).toBeTruthy();
  });

  it('renders My Tasks without calling /open passively until user clicks Open Task', async () => {
    mockSessionValue.apiClient.get.mockResolvedValue({
      success: true,
      data: {
        items: [sampleTask],
        pagination: { page: 1, pageSize: 20, totalItems: 1, totalPages: 1 },
      },
      meta: { requestId: 'req-2' },
    });

    renderWithQuery(<MyTasksView />);

    expect(await screen.findByText('ACME INDUSTRIES')).toBeTruthy();
    expect(mockSessionValue.apiClient.post).not.toHaveBeenCalled();

    const openBtn = screen.getByRole('button', { name: 'Open Task' });
    expect(openBtn).toBeTruthy();
  });

  it('toggles Task Log between Active Tasks and Completed History cursor pagination', async () => {
    mockSessionValue.apiClient.get.mockImplementation(async (_path, opts) => {
      if (opts?.query?.view === 'completed') {
        return {
          success: true,
          data: [
            {
              id: '0195f000-0000-7000-8000-000000000202',
              taskId: 'TASK-000002',
              title: 'Historical Audit',
              entityName: 'ZENITH CORP',
              taskDate: '2026-12-08',
              priority: 'NORMAL',
              status: 'COMPLETED',
              completedAt: '2026-12-09T08:30:00.000Z',
              originalCreator: {
                id: '0195f000-0000-7000-8000-000000000002',
                fullName: 'Former Admin',
                role: 'ADMIN',
                isDeleted: true,
              },
              historicalAssigner: {
                id: '0195f000-0000-7000-8000-000000000003',
                fullName: 'HOD One',
                role: 'HOD',
                isDeleted: false,
              },
              completedEmployee: {
                id: '0195f000-0000-7000-8000-000000000004',
                fullName: 'Former Member',
                role: 'MEMBER',
                isDeleted: true,
              },
              reviewer: {
                id: '0195f000-0000-7000-8000-000000000003',
                fullName: 'HOD One',
                role: 'HOD',
                isDeleted: false,
              },
              version: '4',
            },
          ],
          meta: {
            requestId: 'req-3',
            pagination: { limit: 25, nextCursor: null, hasMore: false },
          },
        };
      }
      return {
        success: true,
        data: {
          items: [sampleTask],
          pagination: { page: 1, pageSize: 25, totalItems: 1, totalPages: 1 },
        },
        meta: { requestId: 'req-4' },
      };
    });

    renderWithQuery(<TaskLogView />);

    expect(await screen.findByText('ACME INDUSTRIES')).toBeTruthy();

    fireEvent.click(screen.getByRole('tab', { name: 'Completed History' }));
    expect(await screen.findByText('ZENITH CORP')).toBeTruthy();
    expect(
      screen.getByText(/Former Member \(MEMBER\) \[Deleted\]/),
    ).toBeTruthy();
  });

  it('displays immutable Completed notice and confidential read-only queries on Task Detail', async () => {
    const completedDetail: TaskDetail = {
      ...sampleTask,
      status: 'COMPLETED',
      completedAt: '2026-12-09T09:30:00.000Z',
      availableActions: {
        edit: false,
        reassign: false,
        delete: false,
        open: false,
        recover: false,
        submitCompletion: false,
        verifyCompletion: false,
        createQuery: false,
      },
      reassignmentHistory: [],
      assignmentRelationships: [
        {
          id: '0195f000-0000-7000-8000-000000000301',
          assignerId: '0195f000-0000-7000-8000-000000000002',
          assignerName: 'Admin User',
          assignerRole: 'ADMIN',
          employeeId: '0195f000-0000-7000-8000-000000000001',
          employeeName: 'Head User',
          employeeRole: 'HEAD',
          creationSource: 'INITIAL_ASSIGNMENT',
          createdAt: '2026-12-09T09:00:00.000Z',
          closedAt: null,
        },
      ],
      historicalCompletion: {
        originalCreator: {
          id: '0195f000-0000-7000-8000-000000000002',
          fullName: 'Admin User',
          role: 'ADMIN',
          isDeleted: false,
        },
        historicalAssigner: {
          id: '0195f000-0000-7000-8000-000000000002',
          fullName: 'Admin User',
          role: 'ADMIN',
          isDeleted: false,
        },
        completedEmployee: {
          id: '0195f000-0000-7000-8000-000000000001',
          fullName: 'Head User',
          role: 'HEAD',
          isDeleted: false,
        },
        reviewer: {
          id: '0195f000-0000-7000-8000-000000000002',
          fullName: 'Admin User',
          role: 'ADMIN',
          isDeleted: false,
        },
        completionRemarks: 'Completed all checks.',
        employeeSnapshotSource: 'LIVE_AT_ACCEPTANCE',
        completedAt: '2026-12-09T09:30:00.000Z',
      },
    };

    mockSessionValue.apiClient.get.mockImplementation(async (path: string) => {
      if (path.endsWith('/completions')) {
        return {
          success: true,
          data: { items: [] },
          meta: { requestId: 'req-c' },
        };
      }
      if (path.endsWith('/queries')) {
        return {
          success: true,
          data: {
            items: [
              {
                id: '0195f000-0000-7000-8000-000000000401',
                queryNumber: 1,
                message: 'Confirmed annexure details.',
                status: 'RESOLVED',
                createdBy: {
                  id: '0195f000-0000-7000-8000-000000000001',
                  fullName: 'Head User',
                  role: 'HEAD',
                },
                createdAt: '2026-12-09T09:10:00.000Z',
                lastMessageAt: '2026-12-09T09:12:00.000Z',
                isHistorical: false,
                isReadOnly: true,
                awaitingMyReply: false,
                version: '2',
                availableActions: {
                  reply: false,
                  resolve: false,
                  reopen: false,
                },
              },
            ],
            pagination: { limit: 30, nextCursor: null, hasMore: false },
          },
          meta: { requestId: 'req-q' },
        };
      }
      if (path.includes('/replies')) {
        return {
          success: true,
          data: {
            items: [],
            pagination: { limit: 100, nextCursor: null, hasMore: false },
          },
          meta: { requestId: 'req-r' },
        };
      }
      return {
        success: true,
        data: completedDetail,
        meta: { requestId: 'req-d' },
      };
    });

    renderWithQuery(<TaskDetailView taskId={completedDetail.id} />);

    expect(await screen.findByText(/Completed & Immutable:/i)).toBeTruthy();
    expect(await screen.findByText('Confirmed annexure details.')).toBeTruthy();
    expect(screen.getAllByText(/Read-Only/i).length).toBeGreaterThanOrEqual(2);
    expect(screen.queryByRole('button', { name: 'Edit Task' })).toBeNull();
  });
});
