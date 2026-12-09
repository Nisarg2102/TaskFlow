import {
  currentRequestId,
  runWithRequestId,
} from '../src/infrastructure/http/request-context';

describe('request correlation context', () => {
  it('isolates concurrent asynchronous requests and restores the outer context', async () => {
    let releaseFirst: (() => void) | undefined;
    const gate = new Promise<void>((resolve) => {
      releaseFirst = resolve;
    });
    const first = runWithRequestId('first', async () => {
      await gate;
      return currentRequestId();
    });
    const second = runWithRequestId('second', async () => {
      await Promise.resolve();
      releaseFirst?.();
      return currentRequestId();
    });
    expect(await Promise.all([first, second])).toEqual(['first', 'second']);
    expect(currentRequestId()).toBeUndefined();
  });
});
