import {
  CanActivate,
  ExecutionContext,
  Inject,
  Injectable,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { SECURITY_LIFETIMES } from '@tasky/config';
import { REQUIRE_REAUTHENTICATION_KEY } from '../decorators/require-reauth.decorator';
import {
  AuthenticationRequiredError,
  ReauthenticationRequiredError,
} from '../errors';
import type { AuthenticatedRequestContext } from '../policies/authorization-context';

@Injectable()
export class ReauthenticationGuard implements CanActivate {
  constructor(@Inject(Reflector) private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const required = this.reflector.getAllAndOverride<boolean>(
      REQUIRE_REAUTHENTICATION_KEY,
      [context.getHandler(), context.getClass()],
    );
    if (!required) {
      return true;
    }

    const request = context
      .switchToHttp()
      .getRequest<AuthenticatedRequestContext>();
    if (!request.actor) {
      throw new AuthenticationRequiredError();
    }
    const reauthAt = request.actor.reauthenticatedAt;
    if (!reauthAt) {
      throw new ReauthenticationRequiredError();
    }
    const ageMs = Date.now() - reauthAt.getTime();
    if (
      ageMs < 0 ||
      ageMs > SECURITY_LIFETIMES.reauthenticationValiditySeconds * 1000
    ) {
      throw new ReauthenticationRequiredError();
    }
    return true;
  }
}
