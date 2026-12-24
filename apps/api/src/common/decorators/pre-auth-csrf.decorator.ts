import { SetMetadata } from '@nestjs/common';

export const REQUIRE_PRE_AUTH_CSRF_KEY = 'requirePreAuthCsrf';

export const RequirePreAuthCsrf = () =>
  SetMetadata(REQUIRE_PRE_AUTH_CSRF_KEY, true);
