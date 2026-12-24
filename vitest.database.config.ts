import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['tests/database/**/*.test.ts'],
    // Keep other container suites off the latency benchmark host during its 50-request burst.
    fileParallelism: false,
    testTimeout: 120_000,
    hookTimeout: 120_000,
  },
});
