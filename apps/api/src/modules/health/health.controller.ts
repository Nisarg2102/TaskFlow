import { Controller, Get, Inject } from '@nestjs/common';
import type { HealthCheckResponse } from '@tasky/contracts';
import { PublicRoute } from '../../common/decorators/public-route.decorator';
import { DatabaseUnavailableError } from '../../common/errors';
import { DatabaseService } from '../../infrastructure/database/database.service';

@PublicRoute()
@Controller('health')
export class HealthController {
  constructor(
    @Inject(DatabaseService) private readonly database: DatabaseService,
  ) {}

  @Get('live')
  getLiveness(): HealthCheckResponse {
    return {
      status: 'ok',
      service: 'api',
    };
  }

  @Get('ready')
  async getReadiness(): Promise<HealthCheckResponse> {
    if (!this.database.isConfigured()) {
      throw new DatabaseUnavailableError('Service dependencies are not ready.');
    }
    const ok = await this.database.ping();
    if (!ok) {
      throw new DatabaseUnavailableError('Service dependencies are not ready.');
    }
    return {
      status: 'ok',
      service: 'api',
      checks: { database: 'up' },
    };
  }
}
