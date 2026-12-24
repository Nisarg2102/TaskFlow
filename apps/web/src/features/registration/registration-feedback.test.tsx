import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { ApplicantStatusView } from './applicant-status-view';
import { RegistrationFlow } from './registration-flow';

const dispatch = vi.hoisted(() => vi.fn());
const status = vi.hoisted(() => vi.fn());
vi.mock('next/navigation', () => ({ useRouter: () => ({}) }));
vi.mock('../../providers/session-provider', () => {
  const apiClient = {};
  return { useSession: () => ({ apiClient }) };
});
vi.mock('./registration.api', () => ({
  fetchMyRegistrationStatus: status,
  requestRegistrationOtp: dispatch,
}));
afterEach(() => {
  cleanup();
  vi.unstubAllEnvs();
  vi.clearAllMocks();
});

it.each(['true', 'false'])(
  'explains new email verification in demo=%s',
  async (demo) => {
    vi.stubEnv('NEXT_PUBLIC_TASKFLOW_DEMO', demo);
    dispatch.mockResolvedValue({ accepted: true });
    render(<RegistrationFlow />);
    fireEvent.change(screen.getByLabelText(/Work email address/), {
      target: { value: 'example@example.com' },
    });
    fireEvent.click(screen.getByText('Send verification code'));
    expect(await screen.findByText(/Six-digit verification code/)).toBeTruthy();
    expect(
      screen.getByText(
        demo === 'true'
          ? /does not send verification codes/
          : /Check your inbox/,
      ),
    ).toBeTruthy();
    expect(status).not.toHaveBeenCalled();
  },
);

it.each([
  ['ACTIVE', /Your account already exists/],
  ['PENDING', /awaiting approval/],
  ['REJECTED', /sign in to reapply/],
] as const)('shows %s without opening OTP entry', async (state, copy) => {
  dispatch.mockResolvedValue({ accepted: false, status: state });
  render(<RegistrationFlow />);
  const email = screen.getByLabelText(/Work email address/);
  fireEvent.change(email, { target: { value: 'example@example.com' } });
  fireEvent.click(screen.getByText('Send verification code'));
  expect(await screen.findByText(copy)).toBeTruthy();
  expect(screen.queryByText(/Six-digit verification code/)).toBeNull();
  expect(screen.queryByText('Resend code')).toBeNull();
  fireEvent.change(email, { target: { value: 'another@example.com' } });
  expect(screen.queryByText(copy)).toBeNull();
});

it.each([
  ['PENDING', /awaiting approval/],
  ['REJECTED', /You can reapply below/],
  ['APPROVED', /registration is approved/],
] as const)('explains %s after sign-in', async (state, copy) => {
  status.mockResolvedValue({
    status: state,
    fullName: 'Test Employee',
    requestedRole: 'MEMBER',
    canReapply: state === 'REJECTED',
    rejectionReason: state === 'REJECTED' ? 'Update details' : null,
  });
  render(<ApplicantStatusView />);
  expect(await screen.findByText(copy)).toBeTruthy();
});
