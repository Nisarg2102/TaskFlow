import {
  CanActivate,
  ExecutionContext,
  Inject,
  Injectable,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { IS_PUBLIC_ROUTE_KEY } from '../decorators/public-route.decorator';
import { AuthenticationRequiredError } from '../errors';
import type { AuthenticatedRequestContext } from '../policies/authorization-context';

@Injectable()
export class AuthenticationGuard implements CanActivate {
  constructor(@Inject(Reflector) private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const isPublic = this.reflector.getAllAndOverride<boolean>(
      IS_PUBLIC_ROUTE_KEY,
      [context.getHandler(), context.getClass()],
    );
    if (isPublic) {
      return true;
    }

    const request = context
      .switchToHttp()
      .getRequest<AuthenticatedRequestContext>();
    if (request.sessionAuthError) {
      throw request.sessionAuthError;
    }
    if (!request.actor) {
      throw new AuthenticationRequiredError();
    }
    return true;
  }
}
