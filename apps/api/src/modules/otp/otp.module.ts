import { Module } from '@nestjs/common';
import { OtpRepository } from './otp.repository';
import { OtpService } from './otp.service';

@Module({
  providers: [OtpRepository, OtpService],
  exports: [OtpRepository, OtpService],
})
export class OtpModule {}
