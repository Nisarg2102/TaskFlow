import { Body, Controller, HttpCode, Inject, Post, Req } from '@nestjs/common';
import { initialAccessSchema, type InitialAccess } from '@tasky/contracts';
import type { IncomingMessage } from 'node:http';
import { RequirePreAuthCsrf } from '../../common/decorators/pre-auth-csrf.decorator';
import { PublicRoute } from '../../common/decorators/public-route.decorator';
import { SchemaValidationPipe } from '../../common/pipes/schema-validation.pipe';
import type { AuthenticatedRequestContext } from '../../common/policies/authorization-context';
import { InitialAccessService } from './initial-access.service';

@Controller('auth/initial-access')
export class InitialAccessController {
  constructor(
    @Inject(InitialAccessService)
    private readonly service: InitialAccessService,
  ) {}
  @PublicRoute()
  @RequirePreAuthCsrf()
  @Post()
  @HttpCode(200)
  activate(
    @Body(new SchemaValidationPipe(initialAccessSchema)) input: InitialAccess,
    @Req() req: IncomingMessage & AuthenticatedRequestContext,
  ) {
    return this.service.activate(input, req.clientIp ?? '127.0.0.1');
  }
}
