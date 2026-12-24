import {
  CanActivate,
  ExecutionContext,
  Inject,
  Injectable,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { SessionScope } from '@tasky/contracts';
import { IS_PUBLIC_ROUTE_KEY } from '../decorators/public-route.decorator';
import { REQUIRED_SESSION_SCOPE_KEY } from '../decorators/session-scope.decorator';
import {
  AuthenticationRequiredError,
  InvalidSessionScopeError,
} from '../errors';
import type { AuthenticatedRequestContext } from '../policies/authorization-context';

@Injectable()
export class SessionScopeGuard implements CanActivate {
  constructor(@Inject(Reflector) private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const isPublic = this.reflector.getAllAndOverride<boolean>(
      IS_PUBLIC_ROUTE_KEY,
      [context.getHandler(), context.getClass()],
    );
    if (isPublic) {
      return true;
    }

    const requiredScope = this.reflector.getAllAndOverride<
      SessionScope | undefined
    >(REQUIRED_SESSION_SCOPE_KEY, [context.getHandler(), context.getClass()]);
    if (!requiredScope) {
      return true;
    }

    const request = context
      .switchToHttp()
      .getRequest<AuthenticatedRequestContext>();
    if (!request.actor) {
      throw new AuthenticationRequiredError();
    }
    if (request.actor.sessionScope !== requiredScope) {
      throw new InvalidSessionScopeError();
    }
    return true;
  }
}
