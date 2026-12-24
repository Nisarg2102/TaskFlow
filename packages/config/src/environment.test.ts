import { describe, expect, it } from 'vitest';
import {
  parseApiEnvironment,
  parseEnvironment,
  parseWebEnvironment,
  parseWorkerEnvironment,
  WORKER_DEFAULTS,
} from './index';

describe('environment validation', () => {
  it('defaults to development when NODE_ENV is absent', () => {
    expect(parseEnvironment({}).NODE_ENV).toBe('development');
  });

  it.each(['development', 'test', 'production'] as const)(
    'accepts the supported %s mode',
    (mode) => {
      expect(parseEnvironment({ NODE_ENV: mode }).NODE_ENV).toBe(mode);
    },
  );

  it('rejects an unsupported mode', () => {
    expect(() => parseEnvironment({ NODE_ENV: 'invalid' })).toThrow();
  });

  it('accepts a PostgreSQL URL when configured', () => {
    const url = 'postgresql://user:example@localhost:5433/tasky_dev';
    expect(parseEnvironment({ DATABASE_URL: url }).DATABASE_URL).toBe(url);
  });

  it.each(['not-a-url', 'https://example.test/db', 'postgresql://localhost/'])(
    'rejects an invalid database URL without exposing it',
    (url) => {
      try {
        parseEnvironment({ DATABASE_URL: url });
        throw new Error('Expected validation failure');
      } catch (error) {
        expect(String(error)).not.toContain(url);
        expect(String(error)).toContain('DATABASE_URL');
      }
    },
  );

  it('parses API, worker, and web defaults and bounds', () => {
    const apiEnv = parseApiEnvironment({});
    expect(apiEnv.PORT).toBe(3001);
    expect(apiEnv.HOST).toBe('127.0.0.1');

    const workerEnv = parseWorkerEnvironment({});
    expect(workerEnv.WORKER_POLL_INTERVAL_MS).toBe(
      WORKER_DEFAULTS.pollIntervalMs,
    );
    expect(workerEnv.WORKER_BATCH_SIZE).toBe(WORKER_DEFAULTS.maxClaimBatch);
    expect(workerEnv.WORKER_CONCURRENCY).toBe(
      WORKER_DEFAULTS.concurrencyPerReplica,
    );
    expect(() => parseWorkerEnvironment({ WORKER_BATCH_SIZE: '21' })).toThrow();

    const webEnv = parseWebEnvironment({});
    expect(webEnv.NEXT_PUBLIC_API_BASE_PATH).toBe('/api/v1');
  });
});
