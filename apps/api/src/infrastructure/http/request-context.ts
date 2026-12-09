import { AsyncLocalStorage } from 'node:async_hooks';

interface RequestContext {
  readonly requestId: string;
}

const contexts = new AsyncLocalStorage<RequestContext>();

/** Correlation data only; this context never grants authorization. */
export function runWithRequestId<T>(requestId: string, callback: () => T): T {
  return contexts.run({ requestId }, callback);
}

export function currentRequestId(): string | undefined {
  return contexts.getStore()?.requestId;
}
