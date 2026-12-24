import { DashboardModule } from '../dashboard/dashboard.module';
import { Module } from '@nestjs/common';
import { TasksModule } from '../tasks/tasks.module';
import { WorkloadController } from './workload.controller';
import { WorkloadService } from './workload.service';

@Module({
  imports: [TasksModule, DashboardModule],
  controllers: [WorkloadController],
  providers: [WorkloadService],
  exports: [WorkloadService],
})
export class WorkloadModule {}
