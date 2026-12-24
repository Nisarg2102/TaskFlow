'use client';

import { GoogleLogo } from '../../components/ui/google-logo';

import { zodResolver } from '@hookform/resolvers/zod';
import {
  reauthenticateRequestSchema,
  type ReauthenticateRequest,
} from '@tasky/contracts';
import { useEffect, useId, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { ErrorState } from '../../components/feedback/error-state';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { ApiClientError } from '../../lib/api/api-client';
import { useSession } from '../../providers/session-provider';
import { reauthenticateWithPassword } from './auth.api';

export function ReauthenticationDialog({
  open,
  canUseGoogle,
  onSuccess,
  onCancel,
}: {
  readonly open: boolean;
  readonly canUseGoogle?: boolean;
  readonly onSuccess: () => void;
  readonly onCancel: () => void;
}) {
  const { apiClient, session, acknowledgeReauthentication } = useSession();
  const showGoogleOption =
    canUseGoogle ?? session?.authenticationMethod === 'GOOGLE';
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const titleId = useId();
  const [errorState, setErrorState] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<ReauthenticateRequest>({
    resolver: zodResolver(reauthenticateRequestSchema),
    defaultValues: { password: '' },
  });

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open) {
      setErrorState(null);
      dialog.returnValue = '';
      if (!dialog.open) {
        if (typeof dialog.showModal === 'function') {
          dialog.showModal();
        } else {
          dialog.setAttribute('open', '');
        }
      }
    } else if (dialog.open || dialog.hasAttribute('open')) {
      if (typeof dialog.close === 'function') {
        dialog.close();
      } else {
        dialog.removeAttribute('open');
      }
    }
  }, [open]);

  if (!open) {
    return null;
  }

  const onSubmit = async (values: ReauthenticateRequest) => {
    setErrorState(null);
    try {
      await reauthenticateWithPassword(apiClient, values);
      acknowledgeReauthentication();
      reset();
      onSuccess();
    } catch (error) {
      setErrorState(
        error instanceof ApiClientError
          ? error.message
          : 'Reauthentication failed.',
      );
    }
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault();
        if (!isSubmitting) onCancel();
      }}
      className="m-auto w-[min(92vw,460px)] rounded-[4px] border border-[#e2e2e2] bg-white p-6 text-[#1a1c1e]"
    >
      <div className="flex flex-col gap-4">
        <div>
          <h2 id={titleId} className="text-lg font-semibold text-[#1a1c1e]">
            Verify your identity
          </h2>
          <p className="mt-1 text-sm text-[#64748b]">
            Recent verification is required before completing this sensitive
            security action.
          </p>
        </div>

        {errorState ? <ErrorState message={errorState} /> : null}

        <form
          onSubmit={handleSubmit(onSubmit)}
          className="flex flex-col gap-4"
          noValidate
        >
          <Input
            label="Current password"
            type="password"
            autoComplete="current-password"
            required
            error={errors.password?.message}
            {...register('password')}
          />

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            {showGoogleOption ? (
              <a
                href="/api/v1/auth/google/reauthenticate"
                className="text-sm font-medium text-[#1d4ed8] hover:underline inline-flex items-center gap-2"
              >
                <GoogleLogo />
                Verify with Google instead
              </a>
            ) : (
              <span className="text-xs text-[#64748b]">
                Verify using your current password.
              </span>
            )}
            <div className="flex gap-2">
              <Button
                variant="outline"
                onClick={onCancel}
                disabled={isSubmitting}
              >
                Cancel
              </Button>
              <Button type="submit" loading={isSubmitting}>
                Verify
              </Button>
            </div>
          </div>
        </form>
      </div>
    </dialog>
  );
}
