import {
  UseGuards,
  type ExecutionContext,
  Body,
  Controller,
  Get,
  Header,
  Headers,
  HttpCode,
  Inject,
  Module,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import {
  reminderKey,
  reminderList,
  createReminder,
  editReminder,
  cancelReminder,
} from '@tasky/contracts';
import { CurrentAccount } from '../../common/decorators/current-account.decorator';
import { RequiredRoles } from '../../common/decorators/required-roles.decorator';
import type { AuthenticatedActor } from '../../common/policies/authorization-context';
import { SchemaValidationPipe } from '../../common/pipes/schema-validation.pipe';
import { RemindersService } from './reminders.service';
const key = () => Headers('idempotency-key');
class OwnerMatch {
  canActivate(ctx: ExecutionContext) {
    const request = ctx
      .switchToHttp()
      .getRequest<{
        actor?: AuthenticatedActor;
        headers: Record<string, string | undefined>;
      }>();
    const expected = request.headers['x-reminder-account'];
    return expected === undefined || expected === request.actor?.accountId;
  }
}
@UseGuards(OwnerMatch)
@Controller('reminders')
@RequiredRoles('HEAD', 'HOD', 'MEMBER')
class RemindersController {
  constructor(@Inject(RemindersService) private service: RemindersService) {}
  @Get()
  @Header('Cache-Control', 'private, no-store')
  list(
    @CurrentAccount() actor: AuthenticatedActor,
    @Query(new SchemaValidationPipe(reminderList))
    query: typeof reminderList._output,
  ) {
    return this.service.list(actor, query.tasks);
  }
  @Post()
  @HttpCode(200)
  @Header('Cache-Control', 'private, no-store')
  create(
    @CurrentAccount() actor: AuthenticatedActor,
    @key() retry: string,
    @Body(new SchemaValidationPipe(createReminder))
    body: typeof createReminder._output,
  ) {
    return this.service.write(
      actor,
      new SchemaValidationPipe(reminderKey).transform(retry),
      body,
    );
  }
  @Patch()
  @Header('Cache-Control', 'private, no-store')
  edit(
    @CurrentAccount() actor: AuthenticatedActor,
    @key() retry: string,
    @Body(new SchemaValidationPipe(editReminder))
    body: typeof editReminder._output,
  ) {
    return this.service.write(
      actor,
      new SchemaValidationPipe(reminderKey).transform(retry),
      body,
    );
  }
  @Post('cancel')
  @HttpCode(200)
  @Header('Cache-Control', 'private, no-store')
  cancel(
    @CurrentAccount() actor: AuthenticatedActor,
    @key() retry: string,
    @Body(new SchemaValidationPipe(cancelReminder))
    body: typeof cancelReminder._output,
  ) {
    return this.service.write(
      actor,
      new SchemaValidationPipe(reminderKey).transform(retry),
      body,
    );
  }
}
@Module({ controllers: [RemindersController], providers: [RemindersService] })
export class RemindersModule {}
