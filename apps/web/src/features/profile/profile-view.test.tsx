import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react';
import type {
  EmployeeRole,
  PendingEmailChange,
  ProfileResponse,
} from '@tasky/contracts';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiClientError } from '../../lib/api/api-error';
import {
  evaluatePasswordDraft,
  formatRequestCountdown,
  getInitials,
  sanitizeOtpDigits,
} from './profile-helpers';
import { ProfileView } from './profile-view';

const mockPush = vi.fn();
const mockReplace = vi.fn();

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: mockPush, replace: mockReplace }),
  usePathname: () => '/profile',
}));

const mockApiClient = {
  get: vi.fn(),
  post: vi.fn(),
  patch: vi.fn(),
  delete: vi.fn(),
  csrfManager: { getToken: () => 'csrf-profile-test' },
};

const mockSetSession = vi.fn();
const mockClearSession = vi.fn();
const mockAcknowledgeReauth = vi.fn();

let currentSessionAccountId = '0195f000-0000-7000-8000-000000000010';
let currentRole: EmployeeRole = 'HEAD';
let currentEmail = 'nisarg.shah@taskflow.org';
let currentFullName = 'Nisarg Shah';
let currentAuthMethod: 'LOCAL' | 'GOOGLE' = 'LOCAL';

vi.mock('../../providers/session-provider', () => ({
  useSession: () => ({
    apiClient: mockApiClient,
    session: {
      accountId: currentSessionAccountId,
      employeeId: currentSessionAccountId,
      role: currentRole,
      sessionScope: 'EMPLOYEE' as const,
      authenticationMethod: currentAuthMethod,
      fullName: currentFullName,
      email: currentEmail,
      epochVersion: 1,
    },
    epochVersion: 1,
    reauthenticationRequired: false,
    setSession: mockSetSession,
    clearSession: mockClearSession,
    acknowledgeReauthentication: mockAcknowledgeReauth,
  }),
}));

function envelope<T>(data: T) {
  return {
    success: true as const,
    data,
    meta: { requestId: 'req-profile-ui' },
  };
}

function makeProfile(
  overrides: Partial<ProfileResponse> = {},
): ProfileResponse {
  const role = overrides.role ?? currentRole;
  return {
    id: currentSessionAccountId,
    fullName: currentFullName,
    email: currentEmail,
    role,
    status: 'ACTIVE',
    authenticationMethods: ['LOCAL'],
    activatedAt: '2026-12-01T00:00:00.000Z',
    version: '1',
    availableActions: {
      editName: role === 'ADMIN' || role === 'HEAD',
      changeEmail: role === 'ADMIN' || role === 'HEAD',
      changePassword: true,
    },
    ...overrides,
  };
}

function renderProfile() {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  });
  return render(
    <QueryClientProvider client={queryClient}>
      <ProfileView />
    </QueryClientProvider>,
  );
}

describe('profile-helpers', () => {
  it('generates initials across multi-word, single-word, whitespace, and Unicode names', () => {
    expect(getInitials('System Admin')).toBe('SA');
    expect(getInitials('Nisarg Shah')).toBe('NS');
    expect(getInitials('Department Head')).toBe('DH');
    expect(getInitials('Rakesh')).toBe('R');
    expect(getInitials('   Alice   Marie   Smith  ')).toBe('AS');
    expect(getInitials('Élodie Moreau')).toBe('ÉM');
    expect(getInitials('   ')).toBe('?');
  });

  it('evaluates password length (8-128 code points) and confirmation matching', () => {
    const short = evaluatePasswordDraft('short7!', 'short7!');
    expect(short.meetsMinLength).toBe(false);
    expect(short.isLengthValid).toBe(false);
    expect(short.passwordsMatch).toBe(true);

    const valid = evaluatePasswordDraft(
      'StrongPassphrase15!',
      'StrongPassphrase15!',
    );
    expect(valid.meetsMinLength).toBe(true);
    expect(valid.withinMaxLength).toBe(true);
    expect(valid.isLengthValid).toBe(true);
    expect(valid.passwordsMatch).toBe(true);

    const tooLong = evaluatePasswordDraft('x'.repeat(129), 'x'.repeat(129));
    expect(tooLong.withinMaxLength).toBe(false);
    expect(tooLong.isLengthValid).toBe(false);

    const mismatch = evaluatePasswordDraft(
      'StrongPassphrase15!',
      'DifferentPhrase15!',
    );
    expect(mismatch.passwordsMatch).toBe(false);
  });

  it('formats expiration countdown cleanly across hours, minutes, and expired requests', () => {
    const base = Date.UTC(2026, 11, 10, 12, 0, 0);
    const inHours = new Date(base + (23 * 60 + 42) * 60_000).toISOString();
    expect(formatRequestCountdown(inHours, base).label).toBe(
      'Expires in 23 hours 42 minutes',
    );

    const inMinutes = new Date(base + 45 * 60_000).toISOString();
    expect(formatRequestCountdown(inMinutes, base).label).toBe(
      'Expires in 45 minutes',
    );

    const expired = new Date(base - 10_000).toISOString();
    const expiredSummary = formatRequestCountdown(expired, base);
    expect(expiredSummary.expired).toBe(true);
    expect(expiredSummary.label).toBe('Request expired');
  });

  it('sanitizes OTP input while preserving leading zeros', () => {
    expect(sanitizeOtpDigits('004219')).toBe('004219');
    expect(sanitizeOtpDigits('00-42a1999')).toBe('004219');
  });
});

describe('ProfileView UI', () => {
  beforeEach(() => {
    currentSessionAccountId = '0195f000-0000-7000-8000-000000000010';
    currentRole = 'HEAD';
    currentEmail = 'nisarg.shah@taskflow.org';
    currentFullName = 'Nisarg Shah';
    currentAuthMethod = 'LOCAL';

    mockApiClient.get.mockReset();
    mockApiClient.post.mockReset();
    mockApiClient.patch.mockReset();
    mockSetSession.mockReset().mockResolvedValue(undefined);
    mockClearSession.mockReset().mockResolvedValue(undefined);
    mockPush.mockReset();
    mockReplace.mockReset();
    window.history.replaceState({}, '', '/profile');

    HTMLDialogElement.prototype.showModal = vi.fn(function (
      this: HTMLDialogElement,
    ) {
      this.setAttribute('open', 'true');
    });
    HTMLDialogElement.prototype.close = vi.fn(function (
      this: HTMLDialogElement,
    ) {
      this.removeAttribute('open');
    });
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    cleanup();
  });

  it.each([
    [
      'reauthenticated=true',
      'Identity verified. You can now initiate your email address change.',
    ],
    [
      'reauth=google_not_linked',
      'Google reauthentication could not verify this profile because your Google account is not linked.',
    ],
    [
      'reauth=failed',
      'Google reauthentication failed or was canceled. Please try again.',
    ],
  ])(
    'shows the Google return outcome for %s on the email tab',
    async (query, message) => {
      window.history.replaceState({}, '', `/profile?${query}`);
      mockApiClient.get.mockImplementation(async (path: string) =>
        envelope(path === '/profile' ? makeProfile() : null),
      );

      renderProfile();

      expect(await screen.findByText(message)).toBeTruthy();
      expect(
        screen
          .getByRole('tab', { name: /email management/i })
          .getAttribute('aria-selected'),
      ).toBe('true');
      expect(mockApiClient.post).not.toHaveBeenCalled();
    },
  );

  it('shows profile header, initials avatar, default Personal Information tab, and inline display name editor for HEAD', async () => {
    const profile = makeProfile();
    mockApiClient.get.mockImplementation(async (path: string) => {
      if (path === '/profile') return envelope(profile);
      if (path === '/profile/email-change') return envelope(null);
      throw new Error(`Unexpected GET ${path}`);
    });
    mockApiClient.patch.mockResolvedValue(
      envelope({ ...profile, fullName: 'Nisarg Patel', version: '2' }),
    );

    renderProfile();

    const headerName = await screen.findByTestId('profile-header-name');
    expect(headerName.textContent).toBe('Nisarg Shah');
    expect(screen.getByTestId('profile-initials-avatar').textContent).toBe(
      'NS',
    );
    expect(
      screen
        .getByRole('tab', { name: 'Personal Information' })
        .getAttribute('aria-selected'),
    ).toBe('true');
    expect(screen.getAllByText('Email and Password').length).toBeGreaterThan(0);

    // Open inline editor
    fireEvent.click(screen.getByRole('button', { name: 'Edit full name' }));
    const saveBtn = screen.getByRole('button', {
      name: 'Save Changes',
    }) as HTMLButtonElement;
    expect(saveBtn.disabled).toBe(true);

    // Cancel restores value with zero API calls
    const nameInput = screen.getByLabelText(/Full Name/i);
    fireEvent.change(nameInput, { target: { value: 'Temporary Name' } });
    expect(saveBtn.disabled).toBe(false);
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(mockApiClient.patch).not.toHaveBeenCalled();
    expect(screen.getByTestId('personal-info-fullname').textContent).toBe(
      'Nisarg Shah',
    );

    // Edit and save
    fireEvent.click(screen.getByRole('button', { name: 'Edit full name' }));
    fireEvent.change(screen.getByLabelText(/Full Name/i), {
      target: { value: 'Nisarg Patel' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Save Changes' }));

    await waitFor(() => {
      expect(mockApiClient.patch).toHaveBeenCalledWith(
        '/profile/name',
        { fullName: 'Nisarg Patel', expectedVersion: 1 },
        expect.anything(),
      );
    });
    expect(screen.getByTestId('profile-header-name').textContent).toBe(
      'Nisarg Patel',
    );
    expect(screen.getByTestId('profile-initials-avatar').textContent).toBe(
      'NP',
    );
    expect(mockSetSession).toHaveBeenCalledWith(
      expect.objectContaining({ fullName: 'Nisarg Patel' }),
    );
  });

  it('supports keyboard tab switching and clears sensitive password inputs when switching tabs', async () => {
    vi.stubEnv('NEXT_PUBLIC_TASKFLOW_DEMO', 'true');
    const profile = makeProfile();
    mockApiClient.get.mockImplementation(async (path: string) => {
      if (path === '/profile') return envelope(profile);
      if (path === '/profile/email-change') return envelope(null);
      throw new Error(`Unexpected GET ${path}`);
    });

    renderProfile();
    await screen.findByTestId('profile-header-name');

    const personalTab = screen.getByRole('tab', {
      name: 'Personal Information',
    });
    personalTab.focus();
    fireEvent.keyDown(personalTab, { key: 'ArrowRight' });

    const securityTab = screen.getByRole('tab', { name: 'Account Security' });
    expect(securityTab.getAttribute('aria-selected')).toBe('true');

    const currentPwInput = screen.getByLabelText(/Current password/i, {
      selector: 'input',
    }) as HTMLInputElement;
    fireEvent.change(currentPwInput, { target: { value: 'SecretPass123456' } });
    expect(currentPwInput.value).toBe('SecretPass123456');

    const showCurrentBtn = screen.getByRole('button', {
      name: 'Show current password',
    });
    fireEvent.click(showCurrentBtn);
    expect(currentPwInput.type).toBe('text');

    // Switch to Email Management and back -> password & visibility must reset
    fireEvent.click(screen.getByRole('tab', { name: 'Email Management' }));
    expect(screen.getByTestId('pending-email-empty').textContent).toBe(
      'No pending email changes.',
    );

    fireEvent.click(screen.getByRole('tab', { name: 'Account Security' }));
    const resetPwInput = screen.getByLabelText(/Current password/i, {
      selector: 'input',
    }) as HTMLInputElement;
    expect(resetPwInput.value).toBe('');
    expect(resetPwInput.type).toBe('password');
  });

  it('validates 8-128 char password policy, confirmation matching, and revokes session on password change', async () => {
    const profile = makeProfile();
    mockApiClient.get.mockImplementation(async (path: string) => {
      if (path === '/profile') return envelope(profile);
      if (path === '/profile/email-change') return envelope(null);
      throw new Error(`Unexpected GET ${path}`);
    });
    mockApiClient.post.mockResolvedValue(envelope({ changed: true }));

    renderProfile();
    await screen.findByTestId('profile-header-name');

    fireEvent.click(screen.getByRole('tab', { name: 'Account Security' }));

    expect(screen.queryByLabelText(/Current password/i)).toBeNull();
    expect(screen.queryByLabelText(/^New password/i)).toBeNull();
    const challengeId = '0195f000-0000-7000-8000-000000000012';
    mockApiClient.post
      .mockResolvedValueOnce(envelope({ challengeId }))
      .mockResolvedValueOnce(
        envelope({ proofExpiresAt: new Date().toISOString() }),
      );
    fireEvent.click(screen.getByRole('button', { name: 'Send OTP' }));
    fireEvent.change(await screen.findByLabelText(/Verification code/), {
      target: { value: '012345' },
    });
    expect(screen.queryByLabelText(/^New password/i)).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Verify OTP' }));
    await screen.findByText('Email verified');
    expect(mockApiClient.post).toHaveBeenCalledWith(
      '/profile/password/verify',
      { challengeId, otp: '012345' },
      expect.anything(),
    );
    mockApiClient.post.mockClear();
    const newInput = screen.getByLabelText(/^New password/i, {
      selector: 'input',
    });
    const confirmInput = screen.getByLabelText(/^Confirm new password/i, {
      selector: 'input',
    });

    fireEvent.change(newInput, { target: { value: 'short-pass' } });
    fireEvent.change(confirmInput, { target: { value: 'different-pass' } });
    fireEvent.click(screen.getByRole('button', { name: 'Update Password' }));

    expect(
      await screen.findByText(/Confirmation password must match/i),
    ).toBeTruthy();
    expect(mockApiClient.post).not.toHaveBeenCalled();

    fireEvent.change(newInput, {
      target: { value: 'NewValidPassphrase2026!' },
    });
    fireEvent.change(confirmInput, {
      target: { value: 'NewValidPassphrase2026!' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Update Password' }));

    await waitFor(() => {
      expect(mockApiClient.post).toHaveBeenCalledWith(
        '/profile/password/change',
        {
          challengeId,
          confirmNewPassword: 'NewValidPassphrase2026!',
          newPassword: 'NewValidPassphrase2026!',
        },
        expect.anything(),
      );
    });
    expect(mockClearSession).toHaveBeenCalled();
    expect(mockReplace).toHaveBeenCalledWith('/login');
  });

  it('renders Google-only Account Security accurately without password form', async () => {
    const profile = makeProfile({
      role: 'ADMIN',
      authenticationMethods: ['GOOGLE'],
      availableActions: {
        editName: true,
        changeEmail: true,
        changePassword: false,
      },
    });
    mockApiClient.get.mockImplementation(async (path: string) => {
      if (path === '/profile') return envelope(profile);
      if (path === '/profile/email-change') return envelope(null);
      throw new Error(`Unexpected GET ${path}`);
    });

    renderProfile();
    await screen.findByTestId('profile-header-name');
    fireEvent.click(screen.getByRole('tab', { name: 'Account Security' }));

    expect(screen.getByText('Not available')).toBeTruthy();
    expect(screen.getByText('Connected')).toBeTruthy();
    expect(
      screen.getByText(/not available for Google-only accounts/i),
    ).toBeTruthy();
    expect(
      screen.queryByRole('button', { name: 'Update Password' }),
    ).toBeNull();
  });

  it('handles self-initiated email change, reauth trigger, pending card countdown, and OTP verification', async () => {
    const profile = makeProfile({ role: 'ADMIN' });
    let pending: PendingEmailChange | null = null;
    const futureExpiry = new Date(
      Date.now() + (23 * 60 + 42) * 60_000,
    ).toISOString();

    mockApiClient.get.mockImplementation(async (path: string) => {
      if (path === '/profile') return envelope(profile);
      if (path === '/profile/email-change') return envelope(pending);
      throw new Error(`Unexpected GET ${path}`);
    });

    mockApiClient.post.mockImplementation(
      async (path: string, body?: unknown) => {
        if (path === '/profile/email-change') {
          pending = {
            id: '0195f000-0000-7000-8000-000000000099',
            proposedEmail: (body as { newEmail: string }).newEmail,
            status: 'PENDING',
            expiresAt: futureExpiry,
            canRequestOtp: false,
          };
          return envelope(pending);
        }
        if (path === `/profile/email-change/${pending?.id}/verify`) {
          return envelope({
            emailChanged: true,
            email: pending?.proposedEmail,
          });
        }
        throw new Error(`Unexpected POST ${path}`);
      },
    );

    renderProfile();
    await screen.findByTestId('profile-header-name');
    fireEvent.click(screen.getByRole('tab', { name: 'Email Management' }));

    // Prevent same-as-current email submission
    fireEvent.change(screen.getByLabelText(/New email address/i), {
      target: { value: 'nisarg.shah@taskflow.org' },
    });
    fireEvent.click(
      screen.getByRole('button', { name: 'Initiate Email Change' }),
    );
    expect(
      await screen.findByText(/New email must differ from your current email/i),
    ).toBeTruthy();

    // Initiate valid new email
    fireEvent.change(screen.getByLabelText(/New email address/i), {
      target: { value: 'updated.admin@taskflow.org' },
    });
    fireEvent.click(
      screen.getByRole('button', { name: 'Initiate Email Change' }),
    );

    const proposed = await screen.findByTestId('pending-proposed-email');
    expect(proposed.textContent).toBe('updated.admin@taskflow.org');
    expect(screen.getByTestId('pending-email-countdown').textContent).toMatch(
      /Expires in 23 hours/i,
    );

    // Resend disabled during cooldown
    const cooldownBtns = screen.getAllByRole('button', {
      name: /Resend cooldown active/i,
    }) as HTMLButtonElement[];
    expect(cooldownBtns.length).toBeGreaterThan(0);
    for (const btn of cooldownBtns) {
      expect(btn.disabled).toBe(true);
    }

    // Enter OTP preserving leading zeros
    const otpInput = screen.getByLabelText(/Verify Email Code/i, {
      selector: 'input',
    }) as HTMLInputElement;
    fireEvent.change(otpInput, { target: { value: '004219' } });
    expect(otpInput.value).toBe('004219');

    const verifyButtons = screen.getAllByRole('button', {
      name: 'Verify Email',
    });
    fireEvent.click(verifyButtons[0]!);

    await waitFor(() => {
      expect(mockApiClient.post).toHaveBeenCalledWith(
        '/profile/email-change/0195f000-0000-7000-8000-000000000099/verify',
        { otp: '004219' },
        expect.anything(),
      );
    });
    expect(mockClearSession).toHaveBeenCalled();
    expect(mockReplace).toHaveBeenCalledWith('/login');
  });

  it('opens ReauthenticationDialog when initiating email change requires fresh identity proof', async () => {
    const profile = makeProfile({ role: 'HEAD' });
    mockApiClient.get.mockImplementation(async (path: string) => {
      if (path === '/profile') return envelope(profile);
      if (path === '/profile/email-change') return envelope(null);
      throw new Error(`Unexpected GET ${path}`);
    });
    mockApiClient.post.mockRejectedValueOnce(
      new ApiClientError({
        code: 'REAUTHENTICATION_REQUIRED',
        message: 'Recent authentication required.',
        httpStatus: 403,
      }),
    );

    renderProfile();
    await screen.findByTestId('profile-header-name');
    fireEvent.click(screen.getByRole('tab', { name: 'Email Management' }));

    fireEvent.change(screen.getByLabelText(/New email address/i), {
      target: { value: 'head.updated@taskflow.org' },
    });
    fireEvent.click(
      screen.getByRole('button', { name: 'Initiate Email Change' }),
    );

    await waitFor(() => {
      expect(HTMLDialogElement.prototype.showModal).toHaveBeenCalled();
    });
    expect(
      screen.getByText(
        /Identity verification is required before initiating an email change/i,
      ),
    ).toBeTruthy();
  });

  it('restricts name/email initiation for MEMBER & HOD while allowing manager-initiated pending verification', async () => {
    currentRole = 'MEMBER';
    currentFullName = 'Rakesh Sharma';
    currentEmail = 'rakesh@taskflow.org';

    const profile = makeProfile({
      role: 'MEMBER',
      availableActions: {
        editName: false,
        changeEmail: false,
        changePassword: true,
      },
    });
    const pending: PendingEmailChange = {
      id: '0195f000-0000-7000-8000-000000000123',
      proposedEmail: 'rakesh.new@taskflow.org',
      status: 'PENDING',
      expiresAt: new Date(Date.now() + 50 * 60_000).toISOString(),
      canRequestOtp: true,
    };

    mockApiClient.get.mockImplementation(async (path: string) => {
      if (path === '/profile') return envelope(profile);
      if (path === '/profile/email-change') return envelope(pending);
      throw new Error(`Unexpected GET ${path}`);
    });
    mockApiClient.post.mockResolvedValue(
      envelope({
        accepted: true,
        expiresInSeconds: 600,
        resendCooldownSeconds: 60,
      }),
    );

    renderProfile();
    await screen.findByTestId('profile-header-name');

    expect(screen.queryByRole('button', { name: 'Edit full name' })).toBeNull();

    fireEvent.click(screen.getByRole('tab', { name: 'Email Management' }));
    expect(
      screen.getByText(/Admin or Head initiated this email change request/i),
    ).toBeTruthy();
    expect(
      screen.queryByRole('button', { name: 'Initiate Email Change' }),
    ).toBeNull();

    // Resend is enabled when canRequestOtp = true
    fireEvent.click(screen.getByRole('button', { name: 'Resend code' }));
    await waitFor(() => {
      expect(mockApiClient.post).toHaveBeenCalledWith(
        '/profile/email-change/0195f000-0000-7000-8000-000000000123/otp',
        undefined,
        expect.anything(),
      );
    });
  });

  it('renders error state with retry when initial profile load fails', async () => {
    const profile = makeProfile({ role: 'HOD' });
    mockApiClient.get
      .mockRejectedValueOnce(
        new ApiClientError({
          code: 'INTERNAL_ERROR',
          message: 'Service temporarily unavailable',
          httpStatus: 503,
          requestId: 'req-err-1',
        }),
      )
      .mockImplementation(async (path: string) => {
        if (path === '/profile') return envelope(profile);
        if (path === '/profile/email-change') return envelope(null);
        throw new Error(`Unexpected GET ${path}`);
      });

    renderProfile();
    expect(
      await screen.findByText('Service temporarily unavailable'),
    ).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
    const header = await screen.findByTestId('profile-header-name');
    expect(header.textContent).toBe('Nisarg Shah');
  });
});
