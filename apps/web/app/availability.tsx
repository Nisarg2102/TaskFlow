'use client';
import { useQueryClient } from '@tanstack/react-query';
import { usePathname } from 'next/navigation';
import { useEffect, useRef, useState, type ReactNode } from 'react';

const slots = [0, 5, 15, 30, 60, 90, 120];
export async function ready(signal: AbortSignal) {
  try {
    const result = await fetch('/api/v1/health/ready', {
      cache: 'no-store',
      credentials: 'omit',
      redirect: 'error',
      signal,
    });
    if (!result.ok) return false;
    const { data } = await result.json();
    return (
      data?.service === 'api' &&
      data.status === 'ok' &&
      data.checks?.database === 'up'
    );
  } catch {
    return false;
  }
}

function WorkerNotice() {
  const [delayed, setDelayed] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    let timer: ReturnType<typeof setTimeout>;
    async function check() {
      if (!document.hidden) {
        try {
          const response = await fetch('/api/worker-status', {
            credentials: 'omit',
            signal: AbortSignal.any([
              controller.signal,
              AbortSignal.timeout(8000),
            ]),
          });
          if (response.status === 204) return;
          setDelayed(!response.ok || (await response.json()).ready !== true);
        } catch {
          if (!controller.signal.aborted) setDelayed(true);
        }
      }
      if (!controller.signal.aborted) timer = setTimeout(check, 60000);
    }
    void check();
    return () => {
      controller.abort();
      clearTimeout(timer);
    };
  }, []);
  return delayed ? (
    <div
      className="bg-amber-50 p-3 text-center text-sm text-amber-950"
      role="status"
    >
      Scheduled reminders and background updates may be delayed. You can keep
      working.
    </div>
  ) : null;
}

export function Availability({ children }: { children: ReactNode }) {
  const path = usePathname() ?? '';
  const bypass = ['/about', '/terms-of-service', '/privacy-policy'].includes(
    path,
  );
  const client = useQueryClient();
  const [phase, setPhase] = useState<'waiting' | 'failed' | 'ready'>('waiting');
  const [mounted, setMounted] = useState(false);
  const retry = useRef(() => {});
  useEffect(() => {
    if (bypass) return;
    let running = false,
      exhausted = false;
    let timer: ReturnType<typeof setTimeout>;
    const controller = new AbortController();
    const { signal } = controller;
    async function probe(index: number, start: number) {
      const ok = await ready(
        AbortSignal.any([signal, AbortSignal.timeout(4500)]),
      );
      if (signal.aborted) return;
      if (ok) {
        running = false;
        setMounted(true);
        setPhase('ready');
        window.dispatchEvent(new Event('taskflow:recovered'));
        // One endpoint can fail while the service remains healthy. Preserve its
        // own error UI and keyboard focus until the user chooses to retry.
        if (index === 0) return;
        void client.refetchQueries({
          type: 'active',
          predicate: (q) =>
            q.state.status === 'error' &&
            [0, 502, 503, 504].includes(
              Number((q.state.error as { httpStatus?: number })?.httpStatus),
            ),
        });
        return;
      }
      setPhase('waiting');
      const next = slots[index + 1];
      if (next === undefined) {
        running = false;
        exhausted = true;
        setPhase('failed');
        return;
      }
      timer = setTimeout(
        () => void probe(index + 1, start),
        Math.max(0, start + next * 1000 - Date.now()),
      );
    }
    function start() {
      if (running || signal.aborted) return;
      running = true;
      if (exhausted) setPhase('waiting');
      exhausted = false;
      void probe(0, Date.now());
    }
    function outage() {
      if (!exhausted) start();
    }
    let checkingGoogle = false;
    async function google(event: MouseEvent) {
      if (
        event.defaultPrevented ||
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey
      )
        return;
      const anchor =
        event.target instanceof Element ? event.target.closest('a') : null;
      if (
        !anchor ||
        anchor.origin !== location.origin ||
        !['/api/v1/auth/google', '/api/v1/auth/google/reauthenticate'].includes(
          anchor.pathname,
        )
      )
        return;
      event.preventDefault();
      if (checkingGoogle || running) return;
      checkingGoogle = true;
      const destination = anchor.href;
      const ok = await ready(
        AbortSignal.any([signal, AbortSignal.timeout(4500)]),
      );
      checkingGoogle = false;
      if (signal.aborted || !anchor.isConnected || running) return;
      if (ok) location.assign(destination);
      else start();
    }
    document.addEventListener('click', google);
    retry.current = start;
    start();
    window.addEventListener('taskflow:unavailable', outage);
    window.addEventListener('online', start);
    return () => {
      document.removeEventListener('click', google);
      controller.abort();
      clearTimeout(timer);
      window.removeEventListener('taskflow:unavailable', outage);
      window.removeEventListener('online', start);
    };
  }, [bypass, client]);
  if (bypass) return children;
  return (
    <>
      {phase !== 'ready' && (
        <section
          role="status"
          aria-live="polite"
          className={
            mounted
              ? 'flex flex-wrap items-center justify-center gap-2 bg-amber-50 p-3 text-center text-sm text-amber-950'
              : 'grid min-h-dvh place-content-center gap-4 bg-white p-6 text-center text-slate-800'
          }
        >
          {!mounted && (
            <strong className="text-3xl text-[#800020]">TaskFlow</strong>
          )}
          <p>
            {phase === 'failed'
              ? 'Unable to connect to TaskFlow. Check your connection and try again.'
              : mounted
                ? 'Reconnecting to TaskFlow, please wait…'
                : 'Starting TaskFlow, please wait…'}
          </p>
          {mounted && <p>Check your last action before submitting it again.</p>}
          {phase === 'failed' && (
            <button
              type="button"
              className="mx-auto rounded-md bg-[#800020] px-5 py-2 text-white"
              onClick={() => retry.current()}
            >
              Retry
            </button>
          )}
        </section>
      )}
      {mounted && (
        <>
          <WorkerNotice />
          {children}
        </>
      )}
    </>
  );
}
