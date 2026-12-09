import { Global, Module } from '@nestjs/common';
import { DatabaseService } from './database.service';

@Global()
@Module({
  providers: [
    {
      provide: DatabaseService,
      useFactory: () => new DatabaseService(process.env.DATABASE_URL),
    },
  ],
  exports: [DatabaseService],
})
export class DatabaseModule {}
