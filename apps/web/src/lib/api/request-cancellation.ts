export interface LinkedAbortController {
  readonly signal: AbortSignal;
  cleanup: () => void;
}

export function createRequestAbortSignal(
  externalSignal?: AbortSignal,
  timeoutMs = process.env.NODE_ENV === 'production' ? 95_000 : 15_000,
): LinkedAbortController {
  const controller = new AbortController();

  const onExternalAbort = () => {
    controller.abort(externalSignal?.reason ?? new Error('Request aborted'));
  };

  if (externalSignal) {
    if (externalSignal.aborted) {
      onExternalAbort();
    } else {
      externalSignal.addEventListener('abort', onExternalAbort, { once: true });
    }
  }

  const timer =
    timeoutMs > 0
      ? setTimeout(() => {
          controller.abort(new Error('Request timeout'));
        }, timeoutMs)
      : null;

  return {
    signal: controller.signal,
    cleanup: () => {
      if (timer !== null) {
        clearTimeout(timer);
      }
      if (externalSignal) {
        externalSignal.removeEventListener('abort', onExternalAbort);
      }
    },
  };
}
