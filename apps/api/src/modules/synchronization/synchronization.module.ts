import { Module } from '@nestjs/common';
import { SynchronizationController } from './synchronization.controller';

@Module({
  controllers: [SynchronizationController],
})
export class SynchronizationFeatureModule {}
