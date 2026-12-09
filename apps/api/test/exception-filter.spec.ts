import 'reflect-metadata';
import { Controller, Get, Module, type INestApplication } from '@nestjs/common';
import { HttpAdapterHost, NestFactory } from '@nestjs/core';
import request from 'supertest';
import { requestIdMiddleware } from '../src/infrastructure/http/request-id.middleware';
import { UnexpectedExceptionFilter } from '../src/infrastructure/http/unexpected-exception.filter';

@Controller('test-only')
class FailureController {
  @Get()
  fail(): never {
    throw new Error('private database and credential details');
  }
}
@Module({ controllers: [FailureController] })
class FailureTestModule {}

describe('unexpected exception handling', () => {
  let app: INestApplication;
  beforeAll(async () => {
    app = await NestFactory.create(FailureTestModule, { logger: false });
    app.use(requestIdMiddleware);
    app.useGlobalFilters(
      new UnexpectedExceptionFilter(app.get(HttpAdapterHost)),
    );
    await app.init();
  });
  afterAll(async () => {
    await app.close();
  });
  it('returns a safe error envelope and correlation ID without internal details', async () => {
    const result = await request(app.getHttpServer())
      .get('/test-only')
      .expect(500);
    expect(result.body).toEqual({
      success: false,
      error: {
        code: 'INTERNAL_ERROR',
        message: 'An unexpected error occurred.',
      },
      meta: { requestId: result.headers['x-request-id'] },
    });
    expect(JSON.stringify(result.body)).not.toContain('private database');
  });
  it('preserves existing HTTP exception statuses', async () => {
    await request(app.getHttpServer()).get('/missing').expect(404);
  });
});
