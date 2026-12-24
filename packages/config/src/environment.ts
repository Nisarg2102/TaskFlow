import { z } from 'zod';
import { WORKER_DEFAULTS } from './public-constants';

const nodeEnvSchema = z
  .enum(['development', 'test', 'production'])
  .default('development');

const postgresUrlSchema = z.string().refine((value) => {
  try {
    const url = new URL(value);
    return (
      (url.protocol === 'postgres:' || url.protocol === 'postgresql:') &&
      url.hostname.length > 0 &&
      url.pathname.length > 1
    );
  } catch {
    return false;
  }
}, 'Must be a PostgreSQL connection URL');

const httpOriginSchema = z.string().refine((value) => {
  try {
    const url = new URL(value);
    return (
      (url.protocol === 'http:' || url.protocol === 'https:') &&
      url.hostname.length > 0
    );
  } catch {
    return false;
  }
}, 'Must be a valid HTTP/HTTPS origin');

const logLevelSchema = z
  .enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent'])
  .default('info');

const portSchema = z.coerce.number().int().min(1).max(65535);

const environmentSchema = z.object({
  NODE_ENV: nodeEnvSchema,
  DATABASE_URL: postgresUrlSchema.optional(),
});

const hexKey32Schema = z
  .string()
  .regex(/^[0-9a-fA-F]{64}$/, 'Must be a 64-character hex-encoded 32-byte key');

const apiEnvironmentSchema = z.object({
  NODE_ENV: nodeEnvSchema,
  PORT: portSchema.default(3001),
  HOST: z.string().min(1).default('127.0.0.1'),
  APP_ORIGIN: httpOriginSchema.default('http://127.0.0.1:3000'),
  DATABASE_URL: postgresUrlSchema.optional(),
  EMAIL_PROVIDER: z.enum(['development', 'resend']).optional(),
  RESEND_API_KEY: z.string().min(1).optional(),
  RESEND_FROM_EMAIL: z.email().optional(),
  SESSION_SECRET: z.string().min(32).optional(),
  OUTBOX_ENCRYPTION_KEY: hexKey32Schema.optional(),
  COOKIE_SECURE: z
    .enum(['true', 'false'])
    .transform((value) => value === 'true')
    .optional(),
  GOOGLE_CLIENT_ID: z.string().min(1).optional(),
  GOOGLE_CLIENT_SECRET: z.string().min(1).optional(),
  GOOGLE_REDIRECT_URI: httpOriginSchema.optional(),
  GOOGLE_REAUTH_REDIRECT_URI: httpOriginSchema.optional(),
  HIBP_SCREENING_MODE: z
    .enum(['offline', 'online', 'disabled'])
    .default('offline'),
  LOG_LEVEL: logLevelSchema,
});

const workerEnvironmentSchema = z.object({
  HOST: z.string().min(1).default('127.0.0.1'),
  PORT: portSchema.optional(),
  NODE_ENV: nodeEnvSchema,
  DATABASE_URL: postgresUrlSchema.optional(),
  OUTBOX_ENCRYPTION_KEY: hexKey32Schema.optional(),
  WORKER_ID: z.string().min(1).max(120).default('worker-local-1'),
  WORKER_POLL_INTERVAL_MS: z.coerce
    .number()
    .int()
    .min(100)
    .max(60_000)
    .default(WORKER_DEFAULTS.pollIntervalMs),
  WORKER_BATCH_SIZE: z.coerce
    .number()
    .int()
    .min(1)
    .max(WORKER_DEFAULTS.maxClaimBatch)
    .default(WORKER_DEFAULTS.maxClaimBatch),
  WORKER_CONCURRENCY: z.coerce
    .number()
    .int()
    .min(1)
    .max(WORKER_DEFAULTS.concurrencyPerReplica)
    .default(WORKER_DEFAULTS.concurrencyPerReplica),
  EMAIL_PROVIDER: z.enum(['development', 'resend']).default('development'),
  RESEND_API_KEY: z.string().min(1).optional(),
  RESEND_FROM_EMAIL: z.email().optional(),
  LOG_LEVEL: logLevelSchema,
});

const webEnvironmentSchema = z.object({
  NODE_ENV: nodeEnvSchema,
  NEXT_PUBLIC_APP_NAME: z.string().min(1).default('TaskFlow'),
  NEXT_PUBLIC_API_BASE_PATH: z.string().startsWith('/').default('/api/v1'),
  APP_INTERNAL_API_ORIGIN: httpOriginSchema.optional(),
});

export type BaseEnvironment = z.infer<typeof environmentSchema>;
export type ApiEnvironment = z.infer<typeof apiEnvironmentSchema>;
export type WorkerEnvironment = z.infer<typeof workerEnvironmentSchema>;
export type WebEnvironment = z.infer<typeof webEnvironmentSchema>;

export function parseEnvironment(
  input: Record<string, string | undefined>,
): BaseEnvironment {
  return environmentSchema.parse(input);
}

export function parseApiEnvironment(
  input: Record<string, string | undefined>,
): ApiEnvironment {
  return apiEnvironmentSchema.parse(input);
}

export function parseWorkerEnvironment(
  input: Record<string, string | undefined>,
): WorkerEnvironment {
  return workerEnvironmentSchema.parse(input);
}

export function parseWebEnvironment(
  input: Record<string, string | undefined>,
): WebEnvironment {
  return webEnvironmentSchema.parse(input);
}
