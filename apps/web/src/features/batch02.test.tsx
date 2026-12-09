import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { QueryProvider } from '../providers/query-provider';
import { SessionProvider } from '../providers/session-provider';
import { LoginForm } from './auth/login-form';
import { ForgotPasswordFlow } from './recovery/forgot-password-flow';
import { RegistrationFlow } from './registration/registration-flow';

vi.mock('next/navigation', () => ({
  useRouter: () => ({
    push: vi.fn(),
    replace: vi.fn(),
  }),
  usePathname: () => '/login',
}));

afterEach(cleanup);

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
});
