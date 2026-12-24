import { Module } from '@nestjs/common';
import { QueriesModule } from '../queries/queries.module';
import { TasksModule } from '../tasks/tasks.module';
import { DashboardController } from './dashboard.controller';
import { DashboardPolicy } from './dashboard.policy';
import { DashboardService } from './dashboard.service';

@Module({
  imports: [TasksModule, QueriesModule],
  controllers: [DashboardController],
  providers: [DashboardPolicy, DashboardService],
  exports: [DashboardPolicy, DashboardService],
})
export class DashboardModule {}
