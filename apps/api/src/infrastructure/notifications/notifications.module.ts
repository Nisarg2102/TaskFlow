import { Global, Module } from '@nestjs/common';
import { NotificationEventService } from './notification-event.service';

@Global()
@Module({
  providers: [NotificationEventService],
  exports: [NotificationEventService],
})
export class NotificationsModule {}
