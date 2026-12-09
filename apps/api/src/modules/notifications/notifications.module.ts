import { Module } from '@nestjs/common';
import { QueriesModule } from '../queries/queries.module';
import { TasksModule } from '../tasks/tasks.module';
import { NotificationsController } from './notifications.controller';
import { NotificationsService } from './notifications.service';

@Module({
  imports: [TasksModule, QueriesModule],
  controllers: [NotificationsController],
  providers: [NotificationsService],
})
export class NotificationCenterModule {}
