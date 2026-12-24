import type { PrismaClient } from '@tasky/database';

export abstract class DeliveryDatabase {
  abstract isConfigured(): boolean;
  abstract getClient(): PrismaClient;
}
export abstract class DeliveryLogger {
  abstract error(event: string, fields: Record<string, unknown>): void;
}
