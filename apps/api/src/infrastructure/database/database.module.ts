import { ChatStore } from '@tasky/database';
import { Global, Module } from '@nestjs/common';
import { DatabaseService } from './database.service';

@Global()
@Module({
  providers: [
    ChatStore,
    {
      provide: DatabaseService,
      useFactory: () => new DatabaseService(process.env.DATABASE_URL),
    },
  ],
  exports: [ChatStore, DatabaseService],
})
export class DatabaseModule {}
