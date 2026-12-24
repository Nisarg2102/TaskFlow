import { Module } from '@nestjs/common';
import { TasksModule } from '../tasks/tasks.module';
import { QueriesController } from './queries.controller';
import { QueriesPolicy } from './queries.policy';
import { QueriesService } from './queries.service';

@Module({
  imports: [TasksModule],
  controllers: [QueriesController],
  providers: [QueriesPolicy, QueriesService],
  exports: [QueriesPolicy],
})
export class QueriesModule {}
