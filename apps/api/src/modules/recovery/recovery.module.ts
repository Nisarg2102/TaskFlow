import { InitialAccessController } from './initial-access.controller';
import { InitialAccessService } from './initial-access.service';
import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { OtpModule } from '../otp/otp.module';
import { RecoveryController } from './recovery.controller';
import { RecoveryService } from './recovery.service';

@Module({
  imports: [AuthModule, OtpModule],
  controllers: [RecoveryController, InitialAccessController],
  providers: [RecoveryService, InitialAccessService],
})
export class RecoveryModule {}
