import {
  Controller,
  Delete,
  Get,
  HttpCode,
  Inject,
  Param,
  Post,
  Query,
} from '@nestjs/common';
import {
  listNotificationsQuerySchema,
  resourceIdSchema,
  type ListNotificationsQuery,
} from '@tasky/contracts';
import { CurrentAccount } from '../../common/decorators/current-account.decorator';
import { RequiredSessionScope } from '../../common/decorators/session-scope.decorator';
import { InvalidIdentifierError } from '../../common/errors';
import { SchemaValidationPipe } from '../../common/pipes/schema-validation.pipe';
import type { AuthenticatedActor } from '../../common/policies/authorization-context';
import { NotificationsService } from './notifications.service';

@Controller('notifications')
@RequiredSessionScope('EMPLOYEE')
export class NotificationsController {
  constructor(
    @Inject(NotificationsService)
    private readonly notificationsService: NotificationsService,
  ) {}

  @Get()
  listNotifications(
    @CurrentAccount() actor: AuthenticatedActor,
    @Query(new SchemaValidationPipe(listNotificationsQuerySchema))
    query: ListNotificationsQuery,
  ) {
    return this.notificationsService.listNotifications(actor, query);
  }

  @Get('summary')
  getSummary(@CurrentAccount() actor: AuthenticatedActor) {
    return this.notificationsService.getSummary(actor);
  }

  @Get('recent')
  getRecent(@CurrentAccount() actor: AuthenticatedActor) {
    return this.notificationsService.getRecent(actor);
  }

  @Post('read-all')
  @HttpCode(200)
  markAllAsRead(@CurrentAccount() actor: AuthenticatedActor) {
    return this.notificationsService.markAllAsRead(actor);
  }

  @Post('clear')
  @HttpCode(200)
  clearAll(@CurrentAccount() actor: AuthenticatedActor) {
    return this.notificationsService.clearAll(actor);
  }

  @Post(':notificationId/read')
  @HttpCode(200)
  markAsRead(
    @CurrentAccount() actor: AuthenticatedActor,
    @Param('notificationId') notificationId: string,
  ) {
    return this.notificationsService.markAsRead(
      actor,
      this.parseUuid(notificationId),
    );
  }

  @Delete(':notificationId')
  @HttpCode(204)
  async deleteNotification(
    @CurrentAccount() actor: AuthenticatedActor,
    @Param('notificationId') notificationId: string,
  ): Promise<void> {
    await this.notificationsService.deleteNotification(
      actor,
      this.parseUuid(notificationId),
    );
  }

  @Get(':notificationId/destination')
  resolveDestination(
    @CurrentAccount() actor: AuthenticatedActor,
    @Param('notificationId') notificationId: string,
  ) {
    return this.notificationsService.resolveDestination(
      actor,
      this.parseUuid(notificationId),
    );
  }

  private parseUuid(raw: string): string {
    const parsed = resourceIdSchema.safeParse(raw);
    if (!parsed.success) {
      throw new InvalidIdentifierError();
    }
    return parsed.data;
  }
}
