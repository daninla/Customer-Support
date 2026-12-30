import type { INestApplication } from '@nestjs/common';
import { apiErrorSchema } from '@support-desk/shared';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { startTestApplication } from '../support/test-application.js';

describe('errors raised before a route is reached', () => {
  let application: INestApplication;

  beforeAll(async () => {
    application = await startTestApplication();
  });
  afterAll(() => application.close());

  const api = () => request(application.getHttpServer());

  it.each(['/api/nothing', '/api', '/api/', '/', '/nothing', '/apiary'])(
    'answers %s with ROUTE_NOT_FOUND',
    async (path) => {
      const response = await api().get(path).expect(404);

      expect(apiErrorSchema.parse(response.body).code).toBe('ROUTE_NOT_FOUND');
    },
  );

  it.each([
    ['broken JSON', 'application/json', '{"email":', 400, 'VALIDATION_FAILED'],
    [
      'an oversized body',
      'application/json',
      JSON.stringify({ email: 'a'.repeat(200_000) }),
      413,
      'PAYLOAD_TOO_LARGE',
    ],
    [
      'an unknown character set',
      'application/json; charset=klingon',
      '{}',
      415,
      'UNSUPPORTED_MEDIA_TYPE',
    ],
  ])('answers %s in the common format', async (_case, contentType, body, status, code) => {
    const response = await api()
      .post('/api/auth/login')
      .set('Content-Type', contentType)
      .send(body)
      .expect(status);

    expect(apiErrorSchema.parse(response.body).code).toBe(code);
  });

  it('does not reveal what the server is built with', async () => {
    const response = await api().get('/api/nothing');

    expect(response.headers).not.toHaveProperty('x-powered-by');
  });

  it('answers a broken address in the common format', async () => {
    const response = await api().get('/api/tickets/%E0').expect(400);

    expect(apiErrorSchema.parse(response.body).code).toBe('VALIDATION_FAILED');
  });
});
