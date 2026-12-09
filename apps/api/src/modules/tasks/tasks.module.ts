import { Module } from '@nestjs/common';
import { CompletedCursorService } from './completed-cursor.service';
import { TasksController } from './tasks.controller';
import { TasksPolicy } from './tasks.policy';
import { TasksRepository } from './tasks.repository';
import { TasksService } from './tasks.service';

@Module({
  controllers: [TasksController],
  providers: [
    TasksPolicy,
    TasksRepository,
    CompletedCursorService,
    TasksService,
  ],
  exports: [TasksPolicy, TasksRepository, CompletedCursorService, TasksService],
})
export class TasksModule {}
