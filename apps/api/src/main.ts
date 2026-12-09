import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { parseApiEnvironment } from '@tasky/config';
import { AppModule } from './app.module';
import { configureApiApp } from './app.setup';

async function bootstrap(): Promise<void> {
  const env = parseApiEnvironment(process.env);
  const app = await NestFactory.create(AppModule);
  app.enableShutdownHooks();
  configureApiApp(app);
  await app.listen(env.PORT, env.HOST);
}

void bootstrap();
