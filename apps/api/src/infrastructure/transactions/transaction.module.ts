import { Global, Module } from '@nestjs/common';
import { LockOrderService } from './lock-order.service';
import { TransactionCoordinator } from './transaction-coordinator';
import { TransactionRetryService } from './transaction-retry.service';

@Global()
@Module({
  providers: [
    LockOrderService,
    TransactionRetryService,
    TransactionCoordinator,
  ],
  exports: [LockOrderService, TransactionRetryService, TransactionCoordinator],
})
export class TransactionModule {}
