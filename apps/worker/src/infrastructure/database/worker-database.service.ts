import { Injectable, OnModuleDestroy } from '@nestjs/common';
import {
  createManagedDatabaseClient,
  type ManagedDatabaseClient,
  type PrismaClient,
} from '@tasky/database';

@Injectable()
export class WorkerDatabaseService implements OnModuleDestroy {
  private client: ManagedDatabaseClient | null = null;

  constructor(connectionString?: string) {
    const url = connectionString ?? process.env.DATABASE_URL;
    if (url) {
      this.client = createManagedDatabaseClient({ connectionString: url });
    }
  }

  isConfigured(): boolean {
    return this.client !== null;
  }

  getClient(): PrismaClient {
    if (!this.client) {
      throw new Error('Worker database connection is not configured.');
    }
    return this.client.prisma;
  }

  async onModuleDestroy(): Promise<void> {
    if (this.client) {
      await this.client.disconnect();
      this.client = null;
    }
  }
}
