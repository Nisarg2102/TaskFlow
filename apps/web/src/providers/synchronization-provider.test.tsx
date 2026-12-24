import {
  QueryClient,
  QueryClientProvider,
  useQuery,
} from '@tanstack/react-query';
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { AuthorizationEpoch, protectedQueryKey } from '../lib/protected-cache';
import { SynchronizationProvider } from './synchronization-provider';

const { get } = vi.hoisted(() => ({ get: vi.fn() }));
const identity = {
  session: { accountId: 'receiver', sessionScope: 'EMPLOYEE' },
  apiClient: { get },
  authorizationEpoch: new AuthorizationEpoch(),
  epochVersion: 0,
};
vi.mock('./session-provider', () => ({ useSession: () => identity }));
vi.mock('../hooks/use-document-visibility', () => ({
  useDocumentVisibility: () => true,
}));
afterEach(cleanup);

it('refreshes cached work when a transfer commits before the first revision poll', async () => {
  const client = new QueryClient({
    defaultOptions: { queries: { staleTime: Infinity, retry: false } },
  });
  const key = protectedQueryKey('receiver', 0, 'tasks');
  client.setQueryData(key, 'No assignments');
  get.mockResolvedValue({ data: { revisions: { TASKS: '2' } } });
  const fetchTasks = vi.fn().mockResolvedValue('Transferred task');
  function TaskList() {
    const { data } = useQuery({ queryKey: key, queryFn: fetchTasks });
    return <p>{data}</p>;
  }
  render(
    <QueryClientProvider client={client}>
      <SynchronizationProvider pollIntervalMs={20}>
        <TaskList />
      </SynchronizationProvider>
    </QueryClientProvider>,
  );
  expect(screen.getByText('No assignments')).toBeTruthy();
  expect(await screen.findByText('Transferred task')).toBeTruthy();
  expect(fetchTasks).toHaveBeenCalledTimes(1);
});
