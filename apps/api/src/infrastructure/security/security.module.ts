import { Global, Module } from '@nestjs/common';
import { SecurityConfigService } from './security-config.service';

@Global()
@Module({
  providers: [SecurityConfigService],
  exports: [SecurityConfigService],
})
export class SecurityModule {}
