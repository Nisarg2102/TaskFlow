import { DatabaseService } from '../database/database.service';
import { ImmediateEmailDispatcher } from './immediate-email-dispatcher';
import { Global, Module } from '@nestjs/common';
import { EmailOutboxService } from './email-outbox.service';

@Global()
@Module({
  providers: [EmailOutboxService, {provide: ImmediateEmailDispatcher, useFactory: ImmediateEmailDispatcher.create, inject: [DatabaseService]}],
  exports: [EmailOutboxService, ImmediateEmailDispatcher],
})
export class EmailOutboxModule {}
