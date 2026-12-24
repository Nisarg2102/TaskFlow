import {
  CanActivate,
  ExecutionContext,
  Inject,
  Injectable,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { EmployeeRole } from '@tasky/contracts';
import { IS_PUBLIC_ROUTE_KEY } from '../decorators/public-route.decorator';
import { REQUIRED_ROLES_KEY } from '../decorators/required-roles.decorator';
import {
  AccountNotActiveError,
  AuthenticationRequiredError,
  ForbiddenError,
  InvalidSessionScopeError,
} from '../errors';
import type { AuthenticatedRequestContext } from '../policies/authorization-context';

@Injectable()
export class RoleGuard implements CanActivate {
  constructor(@Inject(Reflector) private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const isPublic = this.reflector.getAllAndOverride<boolean>(
      IS_PUBLIC_ROUTE_KEY,
      [context.getHandler(), context.getClass()],
    );
    if (isPublic) {
      return true;
    }

    const requiredRoles = this.reflector.getAllAndOverride<
      EmployeeRole[] | undefined
    >(REQUIRED_ROLES_KEY, [context.getHandler(), context.getClass()]);
    if (!requiredRoles || requiredRoles.length === 0) {
      return true;
    }

    const request = context
      .switchToHttp()
      .getRequest<AuthenticatedRequestContext>();
    const actor = request.actor;
    if (!actor) {
      throw new AuthenticationRequiredError();
    }
    if (actor.sessionScope !== 'EMPLOYEE') {
      throw new InvalidSessionScopeError();
    }
    if (actor.status !== 'ACTIVE') {
      throw new AccountNotActiveError();
    }
    if (!actor.role || !requiredRoles.includes(actor.role)) {
      throw new ForbiddenError();
    }
    return true;
  }
}
