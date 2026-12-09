import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { OtpModule } from '../otp/otp.module';
import { RegistrationController } from './registration.controller';
import { RegistrationPolicy } from './registration.policy';
import { RegistrationRepository } from './registration.repository';
import { RegistrationService } from './registration.service';

@Module({
  imports: [AuthModule, OtpModule],
  controllers: [RegistrationController],
  providers: [RegistrationPolicy, RegistrationRepository, RegistrationService],
  exports: [RegistrationService],
})
export class RegistrationModule {}
