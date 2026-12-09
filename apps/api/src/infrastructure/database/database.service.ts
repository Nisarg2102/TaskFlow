import { Injectable, OnModuleDestroy } from '@nestjs/common';
import {
  createManagedDatabaseClient,
  type ManagedDatabaseClient,
  type PrismaClient,
} from '@tasky/database';
import { DatabaseUnavailableError } from '../../common/errors';

/**
 * Separates logical read and write database access while managing a single safe connection pool.
 */
@Injectable()
export class DatabaseService implements OnModuleDestroy {
  private client: ManagedDatabaseClient | null = null;

  constructor(private readonly connectionString?: string) {
    const url = connectionString ?? process.env.DATABASE_URL;
    if (url) {
      this.client = createManagedDatabaseClient({ connectionString: url });
    }
  }

  isConfigured(): boolean {
    return this.client !== null;
  }

  getReadClient(): PrismaClient {
    if (!this.client) {
      throw new DatabaseUnavailableError();
    }
    return this.client.prisma;
  }

  getWriteClient(): PrismaClient {
    if (!this.client) {
      throw new DatabaseUnavailableError();
    }
    return this.client.prisma;
  }

  async ping(): Promise<boolean> {
    if (!this.client) {
      return false;
    }
    return this.client.ping();
  }

  async onModuleDestroy(): Promise<void> {
    if (this.client) {
      await this.client.disconnect();
      this.client = null;
    }
  }
}
