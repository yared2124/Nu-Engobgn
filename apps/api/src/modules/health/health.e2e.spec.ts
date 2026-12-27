import 'reflect-metadata';
import type { INestApplication } from '@nestjs/common';
import { Logger } from '@nestjs/common';
import { APP_FILTER } from '@nestjs/core';
import { Test } from '@nestjs/testing';
import { API_PREFIX, ErrorCode } from '@nu/shared';
import request from 'supertest';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiErrorFilter } from '../../common/errors/api-error.filter';
import { PrismaService } from '../../database/prisma.service';
import { HealthController } from './health.controller';

function httpServerOf(app: INestApplication) {
  return app.getHttpServer() as Parameters<typeof request>[0];
}

describe('HealthController HTTP E2E (mocked Prisma)', () => {
  let app: INestApplication;
  const queryRawMock = vi.fn();
  let errorSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(async () => {
    queryRawMock.mockReset();
    errorSpy = vi.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);

    const moduleRef = await Test.createTestingModule({
      controllers: [HealthController],
      providers: [
        { provide: APP_FILTER, useClass: ApiErrorFilter },
        { provide: PrismaService, useValue: { $queryRaw: queryRawMock } },
      ],
    }).compile();

    app = moduleRef.createNestApplication();
    app.setGlobalPrefix(API_PREFIX);
    await app.init();
  });

  afterEach(async () => {
    errorSpy.mockRestore();
    if (app) {
      await app.close();
    }
  });

  it(`GET /${API_PREFIX}/health returns 200 with ok status and ISO timestamp`, async () => {
    queryRawMock.mockResolvedValue([{ '?column?': 1 }]);

    const res = await request(httpServerOf(app)).get(`/${API_PREFIX}/health`).expect(200);

    expect(res.body).toEqual({
      status: 'ok',
      time: expect.any(String),
    });
    expect(Number.isNaN(Date.parse(res.body.time))).toBe(false);
    expect(queryRawMock).toHaveBeenCalledTimes(1);
  });

  it(`GET /${API_PREFIX}/health returns 500 stable error envelope without leaking DB errors`, async () => {
    queryRawMock.mockRejectedValue(new Error('secret db connection failed'));

    const res = await request(httpServerOf(app))
      .get(`/${API_PREFIX}/health`)
      .set('x-request-id', 'req-health-500')
      .expect(500);

    expect(res.body).toEqual({
      error: {
        code: ErrorCode.INTERNAL_ERROR,
        message: 'Something went wrong. Please try again.',
        requestId: 'req-health-500',
      },
    });
    expect(errorSpy).toHaveBeenCalledWith({
      requestId: 'req-health-500',
      err: 'secret db connection failed',
    });
  });

  it(`GET /${API_PREFIX}/unknown-route returns 404 NOT_FOUND with echoed requestId`, async () => {
    const res = await request(httpServerOf(app))
      .get(`/${API_PREFIX}/unknown-route`)
      .set('x-request-id', 'req-health-404')
      .expect(404);

    expect(res.body.error).toMatchObject({
      code: ErrorCode.NOT_FOUND,
      requestId: 'req-health-404',
    });
  });
});

describe('HealthController HTTP E2E (live Postgres)', () => {
  it.skipIf(!process.env.DATABASE_URL)(
    `GET /${API_PREFIX}/health returns 200 against live Postgres`,
    async () => {
      const moduleRef = await Test.createTestingModule({
        controllers: [HealthController],
        providers: [{ provide: APP_FILTER, useClass: ApiErrorFilter }, PrismaService],
      }).compile();

      const app = moduleRef.createNestApplication();
      app.setGlobalPrefix(API_PREFIX);
      await app.init();

      try {
        const res = await request(httpServerOf(app)).get(`/${API_PREFIX}/health`).expect(200);
        expect(res.body).toMatchObject({ status: 'ok' });
        expect(Number.isNaN(Date.parse(res.body.time))).toBe(false);
      } finally {
        await app.close();
      }
    },
  );
});
