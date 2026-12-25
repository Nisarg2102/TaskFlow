import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { configureApiApp } from '../src/app.setup';

describe('Stage 16 launch hold', () => {
  it.each(['1', 'invalid', '0'])('checks hold setting %s', async (flag) => {
    const original = process.env.TASKFLOW_LAUNCH_HOLD;
    const app = await NestFactory.create(AppModule, { logger: false });
    try {
      process.env.TASKFLOW_LAUNCH_HOLD = flag;
      configureApiApp(app);
      await app.init();
      const api = request(app.getHttpServer());
      await api.get('/api/v1/health/live').expect(200);
      if (flag === '0') {
        await api.get('/unknown').expect(404);
        return;
      }
      await api.get('/api/v1/auth/google/callback').expect(503);
      await api.get('/api/v1/tasks').expect(503);
      await api.post('/api/v1/health/live').expect(503);
      await api
        .post('/api/v1/registration/email/otp')
        .expect('Cache-Control', 'no-store')
        .expect(503);
    } finally {
      if (original === undefined) delete process.env.TASKFLOW_LAUNCH_HOLD;
      else process.env.TASKFLOW_LAUNCH_HOLD = original;
      await app.close();
    }
  });
});
