import { SetMetadata } from '@nestjs/common';
import type { SessionScope } from '@tasky/contracts';

export const REQUIRED_SESSION_SCOPE_KEY = 'tasky:requiredSessionScope';
export const RequiredSessionScope = (scope: SessionScope) =>
  SetMetadata(REQUIRED_SESSION_SCOPE_KEY, scope);
