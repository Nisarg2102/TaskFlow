'use client';
import { useState, useEffect } from 'react';
import {
  googleLinkStartResponseSchema,
  googleLinkResponseSchema,
  operationStatusResponseSchema,
  resourceIdSchema,
} from '@tasky/contracts';
import { Button } from '../../components/ui/button';
import { GoogleLogo } from '../../components/ui/google-logo';
import { useSession } from '../../providers/session-provider';
import { ensureCsrfToken } from '../auth/auth.api';
import { ReauthenticationDialog } from '../auth/reauthentication-dialog';

const expired =
  'This linking request expired or is no longer valid. Verify your password again.';
export function GoogleLink({ connected }: { connected: boolean }) {
  const { apiClient } = useSession();
  const [dialog, setDialog] = useState(false);
  const [busy, setBusy] = useState(false);
  const [preview, setPreview] = useState<{
    id: string;
    email: string;
    expiresAt: string;
  } | null>(null);
  const [message, setMessage] = useState('');
  const [pending, setPending] = useState('');
  const [linked, setLinked] = useState(false);
  useEffect(() => {
    const value = new URLSearchParams(window.location.search).get('googleLink');
    if (!value) return;
    if (value === 'linked' && connected) {
      setMessage('Google account linked. Your password still works.');
      return;
    }
    if (value === 'cancelled') {
      setMessage('Linking cancelled.');
      return;
    }
    if (
      connected &&
      value.startsWith('pending-') &&
      resourceIdSchema.safeParse(value.slice(8)).success
    ) {
      setPending(value.slice(8));
      return;
    }
    if (connected) return;
    if (!resourceIdSchema.safeParse(value).success) {
      setMessage(
        'Google verification failed. Use the same email as your TaskFlow account.',
      );
      return;
    }
    let active = true;
    setBusy(true);
    void (async () => {
      try {
        await ensureCsrfToken(apiClient);
        const { data } = await apiClient.post(
          '/auth/google/link/confirm',
          { attemptId: value, action: 'PREVIEW' },
          { responseSchema: googleLinkResponseSchema },
        );
        if (active && data.outcome === 'VERIFY')
          setPreview({
            id: value,
            email: data.email,
            expiresAt: data.expiresAt,
          });
      } catch {
        if (active) setMessage(expired);
      } finally {
        if (active) setBusy(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [apiClient, connected]);
  useEffect(() => {
    if (!preview) return;
    const timer = setTimeout(
      () => {
        setPreview(null);
        setMessage(expired);
      },
      Math.max(0, Date.parse(preview.expiresAt) - Date.now()),
    );
    return () => clearTimeout(timer);
  }, [preview]);
  useEffect(() => {
    if (!pending) return;
    let active = true;
    let timer: ReturnType<typeof setTimeout>;
    const poll = async () => {
      try {
        const { data } = await apiClient.get('/operations/' + pending, {
          responseSchema: operationStatusResponseSchema,
        });
        if (!active) return;
        if (data.state === 'COMMITTED' && data.resultCode === 'COMPLETED') {
          window.location.replace('/profile?googleLink=linked');
          return;
        }
        if (data.retryAfterSeconds) {
          timer = setTimeout(poll, data.retryAfterSeconds * 1000);
          return;
        }
      } catch {
        /* Leave the association intact. */
      }
      if (active)
        setMessage(
          'Confirmation is pending. Refresh later to check its status.',
        );
    };
    timer = setTimeout(poll, 5000);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [pending, apiClient]);

  async function start() {
    setDialog(false);
    setMessage('');
    setBusy(true);
    try {
      const { data } = await apiClient.post(
        '/auth/google/link',
        { intent: 'LINK' },
        { responseSchema: googleLinkStartResponseSchema },
      );
      if (new URL(data.redirectUrl).origin !== 'https://accounts.google.com')
        throw new Error();
      window.location.assign(data.redirectUrl);
    } catch {
      setMessage(
        'Could not start Google linking. Verify your password and try again.',
      );
      setBusy(false);
    }
  }
  async function decide(action: 'CANCEL' | 'CONFIRM') {
    if (!preview) return;
    setBusy(true);
    try {
      const { data } = await apiClient.post(
        '/auth/google/link/confirm',
        { attemptId: preview.id, action },
        { responseSchema: googleLinkResponseSchema },
      );
      if (data.outcome === 'PENDING' || data.outcome === 'LINKED') {
        setLinked(true);
        window.location.replace(
          '/profile?googleLink=' +
            (data.outcome === 'PENDING'
              ? 'pending-' + data.operation.operationId
              : 'linked'),
        );
      } else if (data.outcome === 'CANCELLED') {
        setMessage('Linking cancelled.');
        window.history.replaceState(null, '', '/profile');
      }
    } catch {
      setMessage(
        'Could not verify the result. Refresh Sign-in Methods before trying again.',
      );
    } finally {
      setBusy(false);
      setPreview(null);
    }
  }
  return (
    <div className="space-y-3 text-sm" aria-busy={busy}>
      {message && <p role="status">{message}</p>}
      {pending ? (
        <p role="status">
          Google sign-in was added. Security confirmation is pending.
        </p>
      ) : preview ? (
        <div className="rounded-lg border border-rose-200 bg-rose-50 p-3">
          <p>
            Link <strong className="break-all">{preview.email}</strong> to your
            TaskFlow account?
          </p>
          <p className="mt-1 text-xs">
            Your password will keep working. Other sessions will be signed out.
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <Button disabled={busy} onClick={() => void decide('CONFIRM')}>
              Confirm Google link
            </Button>
            <Button
              variant="outline"
              disabled={busy}
              onClick={() => void decide('CANCEL')}
            >
              Cancel
            </Button>
          </div>
        </div>
      ) : !connected && !linked ? (
        <Button
          variant="outline"
          disabled={busy}
          onClick={() => setDialog(true)}
        >
          <GoogleLogo />
          {busy ? 'Checking…' : 'Link Google account'}
        </Button>
      ) : null}
      {dialog && (
        <ReauthenticationDialog
          open
          canUseGoogle={false}
          onSuccess={() => void start()}
          onCancel={() => setDialog(false)}
        />
      )}
    </div>
  );
}
