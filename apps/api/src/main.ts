import { chatConnection } from '@tasky/database';
import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { parseApiEnvironment } from '@tasky/config';
import { AppModule } from './app.module';
import { configureApiApp } from './app.setup';

async function bootstrap(): Promise<void> {
  const env = parseApiEnvironment(process.env);
  if (env.NODE_ENV === 'production') {
    if (
      !env.DATABASE_URL ||
      !env.OUTBOX_ENCRYPTION_KEY ||
      !env.RESEND_API_KEY ||
      !env.RESEND_FROM_EMAIL
    )
      throw Error('Missing service credentials');
    chatConnection(process.env);
  }
  const app = await NestFactory.create(AppModule);
  app.enableShutdownHooks();
  if (env.NODE_ENV === 'production') {
    if (
      !env.SESSION_SECRET ||
      !env.COOKIE_SECURE ||
      !env.APP_ORIGIN.startsWith('https://') ||
      env.APP_ORIGIN !== new URL(env.APP_ORIGIN).origin ||
      env.EMAIL_PROVIDER !== 'resend'
    )
      throw new Error(
        'Production requires secure cookies, HTTPS frontend origin and Resend',
      );
    app.enableCors({ origin: env.APP_ORIGIN, credentials: true });
  }
  configureApiApp(app);
  await app.listen(env.PORT, env.HOST);
}

void bootstrap();
