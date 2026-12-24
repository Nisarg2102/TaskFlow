import type {
  AccountStatus,
  AuthenticationMethod,
  EmployeeRole,
  SessionScope,
} from '@tasky/contracts';
import type { DomainError } from '../errors';

export interface AuthenticatedActor {
  readonly accountId: string;
  readonly identityId: string;
  readonly role: EmployeeRole | null;
  readonly status: AccountStatus;
  readonly sessionId: string;
  readonly sessionScope: SessionScope;
  readonly reauthenticatedAt: Date | null;
  readonly csrfSecretToken?: string;
}

export interface AuthenticatedRequestContext {
  actor?: AuthenticatedActor;
  accountEmail?: string;
  accountFullName?: string;
  authenticationMethod?: AuthenticationMethod;
  sessionExpiresAt?: Date;
  sessionAuthError?: DomainError;
  preAuthCsrfExpected?: string;
  preAuthCsrfNonce?: string;
  clientIp?: string;
}
