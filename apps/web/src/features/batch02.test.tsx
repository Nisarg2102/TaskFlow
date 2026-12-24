import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ProtectedRouteShell } from '../components/layout/protected-route-shell';
import { ApiClient } from '../lib/api/api-client';
import { QueryProvider } from '../providers/query-provider';
import { SessionProvider } from '../providers/session-provider';
import { logoutSession } from './auth/auth.api';
import { LoginForm } from './auth/login-form';
import { ReauthenticationDialog } from './auth/reauthentication-dialog';
import { ForgotPasswordFlow } from './recovery/forgot-password-flow';
import { ApplicantStatusView } from './registration/applicant-status-view';
import * as registrationApi from './registration/registration.api';
import { RegistrationFlow } from './registration/registration-flow';

vi.mock('next/navigation', () => ({
  useRouter: () => ({
    push: vi.fn(),
    replace: vi.fn(),
  }),
  usePathname: () => '/login',
}));

afterEach(() => {
  cleanup();
  vi.unstubAllEnvs();
});
it('keeps demo authentication on local forms without broken Google links', () => {
  vi.stubEnv('NEXT_PUBLIC_TASKFLOW_DEMO', 'true');
  renderWithProviders(<LoginForm />);
  renderWithProviders(<RegistrationFlow />);
  expect(screen.queryAllByRole('link', { name: /with Google/i })).toHaveLength(
    0,
  );
  expect(screen.getAllByText(/unavailable in this demo/i)).toHaveLength(2);
  expect(screen.getByRole('button', { name: 'Sign in' })).toBeTruthy();
});

function renderWithProviders(ui: React.ReactNode) {
  return render(
    <QueryProvider>
      <SessionProvider>{ui}</SessionProvider>
    </QueryProvider>,
  );
}

describe('BATCH-02 authentication and onboarding UI flows', () => {
  it('renders login form with email, password, Google option, and collision notice', () => {
    renderWithProviders(
      <LoginForm initialNotice="Sign in using your existing account credentials to continue." />,
    );
    expect(
      screen.getByRole('heading', { name: 'Sign in to TaskFlow' }),
    ).toBeTruthy();
    expect(screen.getByLabelText(/Email address/i)).toBeTruthy();
    expect(screen.getByLabelText(/Password/i)).toBeTruthy();
    expect(
      screen
        .getByRole('link', { name: 'Continue with Google' })
        .getAttribute('href'),
    ).toBe('/api/v1/auth/google?intent=LOGIN');
    expect(
      screen.getByText(
        'Sign in using your existing account credentials to continue.',
      ),
    ).toBeTruthy();
  });

  it('shows the applicant status without the request number', async () => {
    const status = vi
      .spyOn(registrationApi, 'fetchMyRegistrationStatus')
      .mockResolvedValue({
        id: '0195f000-0000-7000-8000-000000000101',
        requestId: 'REQ-000001',
        fullName: 'Sample Applicant',
        email: 'sample@example.com',
        requestedRole: 'MEMBER',
        status: 'PENDING',
        createdAt: '2026-12-09T09:00:00.000Z',
        reviewedAt: null,
        rejectionReason: null,
        canReapply: false,
      });
    try {
      renderWithProviders(<ApplicantStatusView />);
      expect(await screen.findByText('Sample Applicant')).toBeTruthy();
      expect(screen.getByText('PENDING')).toBeTruthy();
      expect(screen.queryByText(/REQ-000001|#1/)).toBeNull();
    } finally {
      status.mockRestore();
    }
  });

  it('renders registration flow and enforces HOD/MEMBER role restriction in Google completion mode', () => {
    renderWithProviders(<RegistrationFlow googleMode />);
    expect(
      screen.getByRole('heading', { name: 'Complete Google registration' }),
    ).toBeTruthy();
    const roleSelect = screen.getByLabelText(
      /Requested role/i,
    ) as HTMLSelectElement;
    const roleValues = Array.from(roleSelect.options).map((o) => o.value);
    expect(roleValues).toEqual(['MEMBER', 'HOD']);
  });

  it('renders password recovery initial email challenge screen', () => {
    renderWithProviders(<ForgotPasswordFlow />);
    expect(
      screen.getByRole('heading', { name: 'Password recovery' }),
    ).toBeTruthy();
    expect(screen.getByLabelText(/Email address/i)).toBeTruthy();
    expect(
      screen.getByRole('button', { name: 'Send verification code' }),
    ).toBeTruthy();
  });

  it('hides Verify with Google instead link on ReauthenticationDialog when account is local-only', () => {
    renderWithProviders(
      <ReauthenticationDialog
        open
        canUseGoogle={false}
        onSuccess={vi.fn()}
        onCancel={vi.fn()}
      />,
    );
    expect(
      screen.queryByRole('link', { name: /Verify with Google/i }),
    ).toBeNull();
    expect(
      screen.getByText('Verify using your current password.'),
    ).toBeTruthy();
  });

  it('fetches CSRF token when missing and succeeds on 204 logout', async () => {
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            success: true,
            data: { csrfToken: 'fresh-csrf-token' },
            meta: { requestId: 'req-csrf' },
          }),
          {
            status: 200,
            headers: {
              'content-type': 'application/json',
              'x-csrf-token': 'fresh-csrf-token',
            },
          },
        ),
      )
      .mockResolvedValueOnce(
        new Response(null, {
          status: 204,
          headers: { 'x-request-id': 'req-logout' },
        }),
      );

    const client = new ApiClient({
      baseUrl: '/api/v1',
      fetchImpl: fetchMock,
    });

    await logoutSession(client);

    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(fetchMock.mock.calls[0]?.[0]).toBe('/api/v1/auth/csrf');
    expect(fetchMock.mock.calls[1]?.[0]).toBe('/api/v1/auth/logout');
    const logoutHeaders = fetchMock.mock.calls[1]?.[1]?.headers as Headers;
    expect(logoutHeaders.get('X-CSRF-Token')).toBe('fresh-csrf-token');
    expect(client.csrfManager.getToken()).toBeNull();
  });

  it('asks for confirmation before signing out in ProtectedRouteShell', () => {
    render(
      <QueryProvider>
        <SessionProvider
          initialSession={{
            accountId: 'acc-confirm',
            role: 'MEMBER',
            sessionScope: 'EMPLOYEE',
            fullName: 'Rakesh',
            email: 'rakesh@tasky.local',
          }}
        >
          <ProtectedRouteShell>
            <div>Workspace body</div>
          </ProtectedRouteShell>
        </SessionProvider>
      </QueryProvider>,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Sign out' }));
    expect(
      screen.getByText(
        'Are you sure you want to sign out of your current TaskFlow session?',
      ),
    ).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(
      screen.queryByText(
        'Are you sure you want to sign out of your current TaskFlow session?',
      ),
    ).toBeNull();
  });
});
