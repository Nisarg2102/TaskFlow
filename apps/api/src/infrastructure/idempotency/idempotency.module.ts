import { Global, Module } from '@nestjs/common';
import { IdempotencyRepository } from './idempotency.repository';
import { IdempotencyService } from './idempotency.service';
import { RequestFingerprintService } from './request-fingerprint.service';

@Global()
@Module({
  providers: [
    RequestFingerprintService,
    IdempotencyRepository,
    IdempotencyService,
  ],
  exports: [
    RequestFingerprintService,
    IdempotencyRepository,
    IdempotencyService,
  ],
})
export class IdempotencyModule {}
