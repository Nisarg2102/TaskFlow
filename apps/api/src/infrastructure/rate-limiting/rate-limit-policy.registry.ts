import type { RateLimitScopeType } from '@tasky/contracts';

export interface RateLimitPolicy {
  readonly operation: string;
  readonly scopeType: RateLimitScopeType;
  readonly maxRequests: number;
  readonly windowSeconds: number;
  readonly blockDurationSeconds?: number;
}

export const RATE_LIMIT_POLICIES: Record<string, RateLimitPolicy> = {
  AUTH_LOGIN_IP: {
    operation: 'auth.login.ip',
    scopeType: 'IP',
    maxRequests: 20,
    windowSeconds: 60,
    blockDurationSeconds: 300,
  },
  AUTH_LOGIN_EMAIL: {
    operation: 'auth.login.email',
    scopeType: 'EMAIL',
    maxRequests: 10,
    windowSeconds: 300,
    blockDurationSeconds: 300,
  },
  OTP_SEND_SCOPE: {
    operation: 'otp.send',
    scopeType: 'SECURE_OPERATION',
    maxRequests: 5,
    windowSeconds: 900,
    blockDurationSeconds: 900,
  },
  MUTATION_ACCOUNT: {
    operation: 'api.mutation.account',
    scopeType: 'ACCOUNT',
    maxRequests: 120,
    windowSeconds: 60,
  },
};
