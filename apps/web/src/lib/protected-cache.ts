import type { QueryClient } from '@tanstack/react-query';

/** Query keys must start with protected, account ID and authorization epoch. */
export function protectedQueryKey(
  accountId: string,
  epoch: number,
  ...parts: readonly unknown[]
) {
  return ['protected', accountId, epoch, ...parts] as const;
}

/** Caller must stop rendering protected views immediately before awaiting this transition. */
export async function clearProtectedCache(client: QueryClient): Promise<void> {
  await client.cancelQueries({ queryKey: ['protected'] });
  client.removeQueries({ queryKey: ['protected'] });
}

/** Tracks local authorization generations. It does not establish authorization. */
export class AuthorizationEpoch {
  #value = 0;

  capture(): number {
    return this.#value;
  }

  invalidate(): void {
    this.#value += 1;
  }

  isCurrent(epoch: number): boolean {
    return epoch === this.#value;
  }
}

/** Invalidate old responses synchronously before cancelling and clearing protected data. */
export async function invalidateAuthorization(
  client: QueryClient,
  epoch: AuthorizationEpoch,
): Promise<void> {
  epoch.invalidate();
  await clearProtectedCache(client);
}
