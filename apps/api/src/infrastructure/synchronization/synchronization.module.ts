import { Global, Module } from '@nestjs/common';
import { SynchronizationRevisionService } from './synchronization-revision.service';

@Global()
@Module({
  providers: [SynchronizationRevisionService],
  exports: [SynchronizationRevisionService],
})
export class SynchronizationInfraModule {}
