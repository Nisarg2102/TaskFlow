import { SetMetadata } from '@nestjs/common';

export const REQUIRE_REAUTHENTICATION_KEY = 'tasky:requireReauth';
export const RequireReauthentication = () =>
  SetMetadata(REQUIRE_REAUTHENTICATION_KEY, true);
