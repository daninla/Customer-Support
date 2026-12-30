import type { INestApplication } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { apiErrorSchema, currentUserResponseSchema } from '@support-desk/shared';
import request from 'supertest';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  deleteAllRecords,
  saveUser,
  signIn,
  startTestApplication,
  TEST_PASSWORD,
} from '../support/test-application.js';

const AGENT_EMAIL = 'agent@example.com';

describe('sign-in', () => {
  let application: INestApplication;
  let agentId: string;

  beforeAll(async () => {
    application = await startTestApplication();
  });
  beforeEach(async () => {
    await deleteAllRecords(application);
    agentId = (await saveUser(application, { email: AGENT_EMAIL, role: 'SUPPORT_AGENT' })).id;
  });
  afterEach(() => vi.unstubAllEnvs());
  afterAll(() => application.close());

  const api = () => request(application.getHttpServer());
  const logIn = (email: string, password: string) =>
    api().post('/api/auth/login').send({ email, password });

  it('returns the user without the password hash and sets the session cookie', async () => {
    const response = await logIn('  Agent@Example.com ', TEST_PASSWORD).expect(200);

    expect(currentUserResponseSchema.strict().parse(response.body).id).toBe(agentId);
    const sessionCookie = response.headers['set-cookie']![0]!;
    expect(sessionCookie).toContain('Max-Age=28800');
    expect(sessionCookie).toContain('Path=/');
    expect(sessionCookie).toContain('HttpOnly');
    expect(sessionCookie).toContain('SameSite=Lax');
    expect(sessionCookie).not.toContain('Secure');
  });

  it('marks the cookie Secure in production', async () => {
    vi.stubEnv('NODE_ENV', 'production');

    const response = await logIn(AGENT_EMAIL, TEST_PASSWORD).expect(200);

    expect(response.headers['set-cookie']![0]).toContain('Secure');
  });

  it('answers a wrong password and an unknown email identically', async () => {
    const wrongPassword = await logIn(AGENT_EMAIL, 'wrong-password').expect(401);
    const unknownEmail = await logIn('nobody@example.com', TEST_PASSWORD).expect(401);

    expect(wrongPassword.body.code).toBe('INVALID_CREDENTIALS');
    expect(unknownEmail.body).toEqual(wrongPassword.body);
    expect(wrongPassword.headers['set-cookie']).toBeUndefined();
  });

  it('names the invalid fields', async () => {
    const response = await logIn('not-an-email', '').expect(400);

    expect(response.body.code).toBe('VALIDATION_FAILED');
    expect(response.body.details.map((detail: { field: string }) => detail.field)).toEqual([
      'email',
      'password',
    ]);
  });

  it('reports broken JSON in the common error format', async () => {
    const response = await api()
      .post('/api/auth/login')
      .set('Content-Type', 'application/json')
      .send('{"email":')
      .expect(400);

    expect(response.body.code).toBe('VALIDATION_FAILED');
  });

  it('returns the current user for a valid cookie', async () => {
    const cookie = await signIn(application, AGENT_EMAIL);

    const response = await api().get('/api/auth/me').set('Cookie', cookie).expect(200);

    expect(currentUserResponseSchema.strict().parse(response.body).email).toBe(AGENT_EMAIL);
  });

  it('rejects a request without a cookie', async () => {
    const response = await api().get('/api/auth/me').expect(401);

    expect(response.body).toMatchObject({ code: 'NOT_AUTHENTICATED', details: null });
  });

  it('rejects a forged token and an expired token', async () => {
    const jwtService = application.get(JwtService, { strict: false });
    const payload = { sub: agentId, role: 'SUPPORT_AGENT' };
    const forgedToken = await jwtService.signAsync(payload, { secret: 'x'.repeat(32) });
    const expiredToken = await jwtService.signAsync(payload, { expiresIn: -60 });

    for (const token of ['garbage', forgedToken, expiredToken]) {
      const response = await api()
        .get('/api/auth/me')
        .set('Cookie', `support_desk_session=${token}`)
        .expect(401);
      expect(response.body.code).toBe('NOT_AUTHENTICATED');
    }
  });

  it('rejects the session of a user who no longer exists', async () => {
    const cookie = await signIn(application, AGENT_EMAIL);
    await deleteAllRecords(application);

    await api().get('/api/auth/me').set('Cookie', cookie).expect(401);
  });

  it('clears the cookie on logout, with or without a session', async () => {
    const response = await api().post('/api/auth/logout').expect(204);

    expect(response.headers['set-cookie']![0]).toMatch(
      /^support_desk_session=;.*Expires=Thu, 01 Jan 1970/,
    );
  });
});

describe('sign-in limit', () => {
  let application: INestApplication;

  beforeAll(async () => {
    vi.stubEnv('LOGIN_ATTEMPTS_PER_MINUTE', '3');
    application = await startTestApplication();
  });
  beforeEach(() => deleteAllRecords(application));
  afterAll(async () => {
    vi.unstubAllEnvs();
    await application.close();
  });

  const logInFrom = (forwardedFor: string) =>
    request(application.getHttpServer())
      .post('/api/auth/login')
      .set('X-Forwarded-For', forwardedFor)
      .send({ email: AGENT_EMAIL, password: 'wrong-password' });

  it('answers 429 after the allowed attempts, in the common error format', async () => {
    for (let attempt = 0; attempt < 3; attempt += 1) await logInFrom('203.0.113.1').expect(401);

    const response = await logInFrom('203.0.113.1').expect(429);

    expect(apiErrorSchema.parse(response.body)).toMatchObject({
      code: 'TOO_MANY_REQUESTS',
      details: null,
    });
  });

  it('counts the address added by the proxy, not the ones the caller claims', async () => {
    for (let attempt = 0; attempt < 3; attempt += 1) {
      await logInFrom(`198.51.100.${attempt}, 203.0.113.2`).expect(401);
    }

    await logInFrom('198.51.100.9, 203.0.113.2').expect(429);
    await logInFrom('203.0.113.3').expect(401);
  });

  it('limits sign-in only', async () => {
    for (let attempt = 0; attempt < 5; attempt += 1) {
      await request(application.getHttpServer()).post('/api/auth/logout').expect(204);
    }
  });
});
