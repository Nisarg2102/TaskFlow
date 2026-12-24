import { QueryClient } from '@tanstack/react-query';
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
} from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { protectedQueryKey } from '../lib/protected-cache';
import { QueryProvider } from '../providers/query-provider';
import { SessionProvider, useSession } from '../providers/session-provider';
import { ConfirmationDialog } from './dialogs/confirmation-dialog';
import { EmptyState } from './feedback/empty-state';
import { ErrorState } from './feedback/error-state';
import { LoadingState } from './feedback/loading-state';
import { AppShell } from './layout/app-shell';
import {
  getNavigationItemsForRole,
  RoleNavigation,
} from './navigation/role-navigation';
import { DataTable, type AppColumnDef } from './tables/data-table';

afterEach(cleanup);

interface SampleRow {
  readonly taskCode: string;
  readonly entityName: string;
}

describe('Shared frontend foundation components', () => {
  it('enforces the role-specific navigation matrix from PRJ-STR-001', () => {
    expect(getNavigationItemsForRole('ADMIN').map((i) => i.id)).toEqual([
      'dashboard',
      'generate-task',
      'task-log',
      'request-log',
      'employee-management',
      'chat',
      'notifications',
      'profile',
    ]);
    expect(getNavigationItemsForRole('HEAD').map((i) => i.id)).toEqual([
      'dashboard',
      'generate-task',
      'my-tasks',
      'task-log',
      'request-log',
      'employee-management',
      'chat',
      'notifications',
      'profile',
    ]);
    expect(getNavigationItemsForRole('HOD').map((i) => i.id)).toEqual([
      'dashboard',
      'generate-task',
      'my-tasks',
      'task-log',
      'chat',
      'notifications',
      'profile',
    ]);
    expect(getNavigationItemsForRole('MEMBER').map((i) => i.id)).toEqual([
      'dashboard',
      'generate-task',
      'my-tasks',
      'task-log',
      'chat',
      'notifications',
      'profile',
    ]);

    render(<RoleNavigation role="MEMBER" currentPath="/my-tasks" />);
    const activeLink = screen.getByRole('link', { name: 'My Tasks' });
    expect(activeLink.getAttribute('aria-current')).toBe('page');
    expect(screen.getByRole('link', { name: 'Generate Task' })).toBeTruthy();
  });

  it('renders native confirmation dialog semantics and handles confirm and cancel', () => {
    const onConfirm = vi.fn();
    const onCancel = vi.fn();

    render(
      <ConfirmationDialog
        open
        destructive
        title="Delete employee account"
        description="This action permanently deletes the active employee record."
        confirmLabel="Delete Employee"
        cancelLabel="Keep Employee"
        onConfirm={onConfirm}
        onCancel={onCancel}
      />,
    );

    const dialog = screen.getByRole('dialog');
    expect(dialog.getAttribute('aria-labelledby')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Delete Employee' }));
    expect(onConfirm).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole('button', { name: 'Keep Employee' }));
    expect(onCancel).toHaveBeenCalledTimes(1);
  });

  it('renders semantic DataTable headers, rows, pagination, loading, empty, and error states', () => {
    const onPageChange = vi.fn();
    const columns: AppColumnDef<SampleRow>[] = [
      { accessorKey: 'taskCode', header: 'Task ID' },
      { accessorKey: 'entityName', header: 'Entity Name' },
    ];

    const { rerender } = render(
      <DataTable
        caption="Active task records"
        data={[{ taskCode: 'TASK-0001', entityName: 'Acme Holdings' }]}
        columns={columns}
        pagination={{
          page: 1,
          totalPages: 3,
          totalCount: 55,
          onPageChange,
        }}
      />,
    );

    expect(
      screen.getByRole('region', { name: 'Active task records' }),
    ).toBeTruthy();
    expect(
      screen.getByRole('columnheader', { name: 'Entity Name' }),
    ).toBeTruthy();
    expect(screen.getByRole('cell', { name: 'Acme Holdings' })).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Next' }));
    expect(onPageChange).toHaveBeenCalledWith(2);

    rerender(
      <DataTable
        caption="Active task records"
        data={[]}
        columns={columns}
        loading
      />,
    );
    expect(
      screen.getByRole('status', { name: 'Loading active task records…' }),
    ).toBeTruthy();

    rerender(
      <DataTable
        caption="Active task records"
        data={[]}
        columns={columns}
        emptyTitle="No tasks yet"
        emptyDescription="Assigned tasks appear here."
      />,
    );
    expect(screen.getByText('No tasks yet')).toBeTruthy();

    render(
      <>
        <LoadingState label="Fetching details" rows={2} />
        <EmptyState title="Empty bucket" description="Nothing found" />
        <ErrorState
          message="Request failed"
          requestId="req-99"
          onRetry={vi.fn()}
        />
      </>,
    );
    expect(screen.getByRole('alert').textContent).toContain('Request failed');
    expect(screen.getByRole('alert').textContent).not.toMatch(
      /Reference ID|req-99/,
    );
  });

  it('shows the demo indicator only for a demo frontend', () => {
    vi.stubEnv('NEXT_PUBLIC_TASKFLOW_DEMO', 'true');
    const { unmount } = render(
      <AppShell role="HEAD" userName="Demo User">
        Content
      </AppShell>,
    );
    expect(screen.getByText('DEMO ENVIRONMENT')).toBeTruthy();
    unmount();
    vi.stubEnv('NEXT_PUBLIC_TASKFLOW_DEMO', '');
    render(
      <AppShell role="HEAD" userName="Normal User">
        Content
      </AppShell>,
    );
    expect(screen.queryByText('DEMO ENVIRONMENT')).toBeNull();
    vi.unstubAllEnvs();
  });

  it('renders AppShell landmarks and invalidates protected query cache on session transition', async () => {
    const queryClient = new QueryClient();
    queryClient.setQueryData(protectedQueryKey('acc-1', 0, 'tasks'), [
      'cached-task',
    ]);

    function SessionControls() {
      const { epochVersion, clearSession } = useSession();
      return (
        <div>
          <span data-testid="epoch">{epochVersion}</span>
          <button type="button" onClick={() => void clearSession()}>
            Sign out
          </button>
        </div>
      );
    }

    render(
      <QueryProvider client={queryClient}>
        <SessionProvider
          initialSession={{
            accountId: 'acc-1',
            role: 'HEAD',
            sessionScope: 'EMPLOYEE',
            fullName: 'Priya Nair',
            email: 'priya@tasky.local',
          }}
        >
          <AppShell role="HEAD" userName="Priya Nair" currentPath="/dashboard">
            <SessionControls />
          </AppShell>
        </SessionProvider>
      </QueryProvider>,
    );

    expect(
      screen.getByRole('link', { name: 'Skip to main content' }),
    ).toBeTruthy();
    const brandLinks = screen.getAllByRole('link', { name: 'TaskFlow' });
    expect(brandLinks.length).toBeGreaterThan(0);
    for (const link of brandLinks) {
      expect(link.getAttribute('href')).toBe('/dashboard');
    }
    expect(screen.getByRole('main')).toBeTruthy();
    expect(screen.getByTestId('epoch').textContent).toBe('0');

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Sign out' }));
    });

    expect(screen.getByTestId('epoch').textContent).toBe('1');
    expect(
      queryClient.getQueryData(protectedQueryKey('acc-1', 0, 'tasks')),
    ).toBeUndefined();
  });

  it('renders Sign out under Profile in both desktop sidebar and mobile drawer when onSignOut is provided', () => {
    const onSignOut = vi.fn();
    render(
      <QueryProvider>
        <SessionProvider
          initialSession={{
            accountId: 'acc-2',
            role: 'MEMBER',
            sessionScope: 'EMPLOYEE',
            fullName: 'Rakesh',
            email: 'rakesh@tasky.local',
          }}
        >
          <AppShell
            role="MEMBER"
            userName="Rakesh"
            currentPath="/dashboard"
            onSignOut={onSignOut}
          >
            <div>Body</div>
          </AppShell>
        </SessionProvider>
      </QueryProvider>,
    );

    const desktopSidebar = screen.getByLabelText('Workspace sidebar');
    const desktopText = desktopSidebar.textContent ?? '';
    expect(desktopText.indexOf('Profile')).toBeGreaterThan(-1);
    expect(desktopText.indexOf('Sign out')).toBeGreaterThan(
      desktopText.indexOf('Profile'),
    );

    fireEvent.click(
      screen.getByRole('button', { name: 'Open navigation menu' }),
    );
    const drawer = document.getElementById('mobile-navigation-drawer');
    expect(drawer).toBeTruthy();

    const drawerText = drawer?.textContent ?? '';
    expect(drawerText.indexOf('Profile')).toBeGreaterThan(-1);
    expect(drawerText.indexOf('Sign out')).toBeGreaterThan(
      drawerText.indexOf('Profile'),
    );

    const signOutButtons = screen.getAllByRole('button', { name: 'Sign out' });
    fireEvent.click(signOutButtons[0]!);
    expect(onSignOut).toHaveBeenCalledTimes(1);
  });
});
