'use client';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { initialAccessSchema, initialAccessResult } from '@tasky/contracts';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { useSession } from '../../providers/session-provider';
import { ApiClientError } from '../../lib/api/api-client';
import { ensureCsrfToken } from '../auth/auth.api';

export function InitialAccess() {
  const { apiClient } = useSession();
  const proof = useRef('');
  const [stage, setStage] = useState<'loading' | 'missing' | 'ready' | 'done'>(
    'loading',
  );
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  useEffect(() => {
    if (proof.current) return;
    const fragment = window.location.hash.slice(1);
    if (fragment)
      window.history.replaceState(
        window.history.state,
        '',
        window.location.pathname,
      );
    if (!/^[A-Za-z0-9_-]{43}$/.test(fragment)) {
      setStage('missing');
      return;
    }
    proof.current = fragment;
    setStage('ready');
  }, []);
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;
    const fields = new FormData(e.currentTarget);
    const parsed = initialAccessSchema.safeParse({
      invitation: proof.current,
      newPassword: fields.get('newPassword'),
      confirmation: fields.get('confirmation'),
    });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? 'Check both passwords.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      await ensureCsrfToken(apiClient);
      await apiClient.post('/auth/initial-access', parsed.data, {
        responseSchema: initialAccessResult,
        timeoutMs: 90000,
      });
      proof.current = '';
      setStage('done');
    } catch (err) {
      apiClient.csrfManager.clear();
      setError(
        err instanceof ApiClientError
          ? err.message
          : 'Unable to set your password. Please try again.',
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-semibold">
        {stage === 'done' ? 'Account set up' : 'Set up your TaskFlow account'}
      </h1>
      {stage === 'loading' && <p role="status">Checking invitation…</p>}
      {stage === 'missing' && (
        <p role="alert">
          Open the complete link from your invitation email to set your
          password.
        </p>
      )}
      {stage === 'done' && (
        <p role="status">
          Your email is verified and your password has been saved. Sign-in will
          be available when TaskFlow opens.
        </p>
      )}
      {stage === 'ready' && (
        <form onSubmit={submit} className="space-y-4">
          <p>
            Choose a password of 8–128 characters. Saving it verifies your email
            and activates your account.
          </p>
          <Input
            required
            type="password"
            label="New password"
            name="newPassword"
            autoComplete="new-password"
          />
          <Input
            required
            type="password"
            label="Confirm password"
            name="confirmation"
            autoComplete="new-password"
          />
          {error && (
            <p className="text-red-800" role="alert">
              {error}
            </p>
          )}
          <Button type="submit" loading={busy}>
            Verify email and set password
          </Button>
        </form>
      )}
    </div>
  );
}
