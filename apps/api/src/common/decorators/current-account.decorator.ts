import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { AuthenticationRequiredError } from '../errors';
import type {
  AuthenticatedActor,
  AuthenticatedRequestContext,
} from '../policies/authorization-context';

export const CurrentAccount = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): AuthenticatedActor => {
    const request = ctx
      .switchToHttp()
      .getRequest<AuthenticatedRequestContext>();
    if (!request.actor) {
      throw new AuthenticationRequiredError();
    }
    return request.actor;
  },
);
