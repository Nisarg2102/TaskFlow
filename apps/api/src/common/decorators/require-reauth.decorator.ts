import { SetMetadata } from '@nestjs/common';

export const REQUIRE_REAUTHENTICATION_KEY = 'tasky:requireReauth';
export const RequireReauthentication = (required = true) =>
  SetMetadata(REQUIRE_REAUTHENTICATION_KEY, required);
