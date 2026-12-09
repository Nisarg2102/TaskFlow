import 'reflect-metadata';
import type { INestApplication } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { requestIdMiddleware } from '../src/infrastructure/http/request-id.middleware';

describe('API foundation', () => {
  let app: INestApplication;

  beforeAll(async () => {
    app = await NestFactory.create(AppModule, { logger: false });
    app.use(requestIdMiddleware);
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it('returns a validated client correlation ID', async () => {
    const id = '019c1234-5678-7000-8000-123456789abc';
    const response = await request(app.getHttpServer())
      .get('/unknown')
      .set('X-Request-ID', id);
    expect(response.headers['x-request-id']).toBe(id);
  });

  it('replaces malformed correlation IDs with a generated UUID', async () => {
    const response = await request(app.getHttpServer())
      .get('/unknown')
      .set('X-Request-ID', 'unsafe-value');
    expect(response.headers['x-request-id']).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/,
    );
  });

  it('prevents caching and content type sniffing on API responses', async () => {
    const response = await request(app.getHttpServer()).get('/api/v1/tasks');
    expect(response.headers['cache-control']).toBe('no-store');
    expect(response.headers['x-content-type-options']).toBe('nosniff');
  });

  it('does not expose an undocumented business endpoint', async () => {
    await request(app.getHttpServer()).get('/api/v1/tasks').expect(404);
  });
});
