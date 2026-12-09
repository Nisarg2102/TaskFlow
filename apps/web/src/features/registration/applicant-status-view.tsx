'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import {
  registrationReapplyRequestSchema,
  type ApplicantRegistrationStatus,
  type RegistrationReapplyRequest,
} from '@tasky/contracts';
import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { ErrorState } from '../../components/feedback/error-state';
import { LoadingState } from '../../components/feedback/loading-state';
import { SuccessFeedback } from '../../components/feedback/success-feedback';
import { Badge } from '../../components/ui/badge';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { ApiClientError } from '../../lib/api/api-client';
import { useSession } from '../../providers/session-provider';
import { logoutSession } from '../auth/auth.api';
import {
  fetchMyRegistrationStatus,
  reapplyForRegistration,
} from './registration.api';

export function ApplicantStatusView() {
  const { apiClient, clearSession } = useSession();
  const [statusData, setStatusData] =
    useState<ApplicantRegistrationStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const form = useForm<RegistrationReapplyRequest>({
    resolver: zodResolver(registrationReapplyRequestSchema),
    defaultValues: { fullName: '', requestedRole: 'MEMBER' },
  });

  const loadStatus = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const data = await fetchMyRegistrationStatus(apiClient);
      setStatusData(data);
      form.reset({
        fullName: data.fullName,
        requestedRole: data.requestedRole,
      });
    } catch (error) {
      setErrorMsg(
        error instanceof ApiClientError
          ? error.message
          : 'Could not retrieve registration status.',
      );
    } finally {
      setLoading(false);
    }
  }, [apiClient, form]);

  useEffect(() => {
    void loadStatus();
  }, [loadStatus]);

  const handleReapply = async (values: RegistrationReapplyRequest) => {
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      const res = await reapplyForRegistration(apiClient, values);
      setSuccessMsg(
        `Reapplication ${res.registration.requestId} submitted for review.`,
      );
      await loadStatus();
    } catch (error) {
      setErrorMsg(
        error instanceof ApiClientError
          ? error.message
          : 'Unable to submit reapplication.',
      );
    }
  };

  const handleSignOut = async () => {
    await logoutSession(apiClient);
    await clearSession();
  };

  if (loading) {
    return <LoadingState label="Loading registration status…" rows={3} />;
  }

  if (errorMsg && !statusData) {
    return (
      <div className="flex flex-col gap-4">
        <ErrorState message={errorMsg} onRetry={() => void loadStatus()} />
        <Link href="/login" className="text-sm text-[#1d4ed8] hover:underline">
          Go to sign in
        </Link>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[#1a1c1e]">
            Registration status
          </h1>
          {statusData ? (
            <p className="mt-1 font-mono text-sm text-[#64748b]">
              {statusData.requestId}
            </p>
          ) : null}
        </div>
        {statusData ? (
          <Badge
            variant={
              statusData.status === 'APPROVED'
                ? 'success'
                : statusData.status === 'REJECTED'
                  ? 'danger'
                  : 'warning'
            }
          >
            {statusData.status}
          </Badge>
        ) : null}
      </div>

      {errorMsg ? <ErrorState message={errorMsg} /> : null}
      <SuccessFeedback message={successMsg} />

      {statusData ? (
        <dl className="grid grid-cols-1 gap-3 rounded-[4px] border border-[#e2e2e2] bg-[#f9f9f9] p-4 text-sm">
          <div>
            <dt className="text-xs font-medium text-[#64748b]">
              Applicant name
            </dt>
            <dd className="font-medium text-[#1a1c1e]">
              {statusData.fullName}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-[#64748b]">Email</dt>
            <dd className="text-[#1a1c1e]">{statusData.email}</dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-[#64748b]">
              Requested role
            </dt>
            <dd className="text-[#1a1c1e]">{statusData.requestedRole}</dd>
          </div>
          {statusData.rejectionReason ? (
            <div>
              <dt className="text-xs font-medium text-[#64748b]">
                Reviewer remarks
              </dt>
              <dd className="mt-0.5 text-[#1a1c1e]">
                {statusData.rejectionReason}
              </dd>
            </div>
          ) : null}
        </dl>
      ) : null}

      {statusData?.status === 'APPROVED' ? (
        <div className="flex flex-col gap-3 rounded-[4px] border border-green-200 bg-green-50 p-4 text-sm text-[#15803d]">
          <p className="font-medium">
            Your registration is approved. Sign in fresh to access your employee
            dashboard.
          </p>
          <Link
            href="/login"
            className="inline-flex min-h-[40px] w-fit items-center rounded-[4px] bg-[#760009] px-4 py-2 font-medium text-white hover:bg-[#991b1b]"
          >
            Sign in as Employee
          </Link>
        </div>
      ) : null}

      {statusData?.canReapply ? (
        <form
          onSubmit={form.handleSubmit(handleReapply)}
          className="flex flex-col gap-4 border-t border-[#e2e2e2] pt-4"
          noValidate
        >
          <h2 className="text-base font-semibold text-[#1a1c1e]">
            Submit reapplication
          </h2>
          <Input
            label="Full name"
            required
            error={form.formState.errors.fullName?.message}
            {...form.register('fullName')}
          />
          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="reapply-role"
              className="text-sm font-medium text-[#1a1c1e]"
            >
              Requested role
            </label>
            <select
              id="reapply-role"
              className="min-h-[40px] rounded-[4px] border border-[#e2e2e2] bg-white px-3 py-2 text-sm text-[#1a1c1e]"
              {...form.register('requestedRole')}
            >
              <option value="MEMBER">Member</option>
              <option value="HOD">Head of Department (HOD)</option>
            </select>
          </div>
          <Button type="submit" loading={form.formState.isSubmitting}>
            Reapply now
          </Button>
        </form>
      ) : null}

      <div className="flex justify-end border-t border-[#e2e2e2] pt-3">
        <Button
          variant="outline"
          size="sm"
          onClick={() => void handleSignOut()}
        >
          Sign out
        </Button>
      </div>
    </div>
  );
}
