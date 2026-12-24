import type { BrowserContext } from '@playwright/test';

// Use only the existing disposable browser contexts. No external runner receives credentials.
export async function deadlineLoad(base: string, contexts: BrowserContext[]) {
  if (
    !process.env.DATABASE_URL?.endsWith('/tasky_e2e_fullstack') ||
    !/^http:\/\/127\.0\.0\.1:\d+$/.test(base)
  )
    throw Error('Local disposable fixture required');
  const results = await Promise.all(
    Array.from({ length: 100 }, async (_, index) => {
      const start = performance.now();
      const response = await contexts[index % contexts.length].request.get(
        base +
          '/api/v1/' +
          (index % 2 ? 'tasks/my' : 'tasks') +
          '?deadline=UPCOMING',
        { maxRedirects: 0 },
      );
      const ms = performance.now() - start;
      const valid =
        response.ok() && Array.isArray((await response.json()).data?.items);
      await response.dispose();
      return { ms, valid };
    }),
  );
  const successful = results.filter((r) => r.valid);
  const p95 = results.map((r) => r.ms).sort((a, b) => a - b)[94]!;
  console.log('CR006 load', successful.length, 'of 100, p95 ms', p95);
  if (successful.length !== 100) throw Error('Deadline load failed');
  if (p95 >= 500) throw Error('Deadline list p95 exceeded the 500 ms target');
}
