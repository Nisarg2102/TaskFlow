import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { TaskDetailView } from './task-detail-view';

const mocks = vi.hoisted(() => ({
  get: vi.fn(),
  post: vi.fn(),
  push: vi.fn(),
}));
vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: mocks.push }),
  usePathname: () => '/tasks/task',
}));
vi.mock('../../providers/session-provider', () => ({
  useSession: () => ({
    apiClient: {
      get: mocks.get,
      post: mocks.post,
      csrfManager: { getToken: () => 'csrf' },
    },
    session: {
      accountId: '0195f000-0000-7000-8000-000000000001',
      role: 'MEMBER',
      sessionScope: 'EMPLOYEE',
    },
    epochVersion: 1,
  }),
}));

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

it('lets the current Member select and confirm transfer with no reason field', async () => {
  const task = {
    id: '0195f000-0000-7000-8000-000000000101',
    taskId: 'TASK-000001',
    title: 'Review work',
    entityName: 'ACME',
    taskDate: '2026-12-09',
    description: 'Review',
    priority: 'NORMAL',
    status: 'ASSIGNED',
    currentAssigner: {
      id: '0195f000-0000-7000-8000-000000000002',
      fullName: 'Manager',
      role: 'HOD',
    },
    currentAssignee: {
      id: '0195f000-0000-7000-8000-000000000001',
      fullName: 'Member',
      role: 'MEMBER',
    },
    isUnassigned: false,
    createdAt: '2026-12-09T09:00:00Z',
    assignedAt: '2026-12-09T09:00:00Z',
    assignerResponsibilitySince: '2026-12-09T09:00:00Z',
    lastModifiedAt: '2026-12-09T09:00:00Z',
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
    reassignmentHistory: [],
    assignmentRelationships: [],
    historicalCompletion: null,
  };
  mocks.get.mockImplementation(async (path: string) => {
    if (path.startsWith('/reminders?'))
      return { data: { now: new Date().toISOString(), items: [] } };
    if (path.endsWith('/transfer-candidates'))
      return {
        data: {
          items: [
            {
              id: '0195f000-0000-7000-8000-000000000003',
              fullName: 'Recipient',
              email: 'r@example.com',
              role: 'MEMBER',
            },
          ],
        },
      };
    if (path.endsWith('/queries'))
      return {
        data: {
          items: [],
          pagination: { limit: 30, nextCursor: null, hasMore: false },
        },
      };
    if (path.endsWith('/completions')) return { data: { items: [] } };
    return { data: task };
  });
  mocks.post.mockResolvedValue({ data: { transferred: true } });
  render(
    <QueryClientProvider
      client={
        new QueryClient({ defaultOptions: { queries: { retry: false } } })
      }
    >
      <TaskDetailView taskId={task.id} />
    </QueryClientProvider>,
  );
  fireEvent.click(await screen.findByRole('button', { name: 'Transfer Task' }));
  const select = await screen.findByLabelText('Transfer to');
  await screen.findByRole('option', { name: 'Recipient (Member)' });
  fireEvent.change(select, {
    target: { value: '0195f000-0000-7000-8000-000000000003' },
  });
  expect(screen.queryByLabelText(/reason|remarks|explanation/i)).toBeNull();
  fireEvent.click(screen.getByRole('button', { name: 'Continue' }));
  const dialog = screen.getByRole('dialog');
  fireEvent.click(
    within(dialog).getByRole('button', { name: 'Transfer Task' }),
  );
  await waitFor(() =>
    expect(mocks.post).toHaveBeenCalledWith(
      '/tasks/0195f000-0000-7000-8000-000000000101/transfer',
      {
        replacementEmployeeId: '0195f000-0000-7000-8000-000000000003',
        expectedVersion: 1,
      },
      expect.objectContaining({ idempotent: true }),
    ),
  );
  await waitFor(() => expect(mocks.push).toHaveBeenCalledWith('/my-tasks'));
});
