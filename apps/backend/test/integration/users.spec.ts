import type { INestApplication } from '@nestjs/common';
import { agentNameListSchema, userListSchema, userSchema } from '@support-desk/shared';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { ListUsersUseCase } from '../../src/modules/users/application/list-users.use-case.js';
import {
  deleteAllRecords,
  saveUser,
  signIn,
  startTestApplication,
} from '../support/test-application.js';

const UNKNOWN_USER_ID = '00000000-0000-4000-8000-000000000000';

const newAgent = {
  name: 'New Agent',
  email: 'new.agent@example.com',
  role: 'SUPPORT_AGENT',
  password: 'first-password',
};

describe('users', () => {
  let application: INestApplication;
  let adminCookie: string;
  let agentCookie: string;
  let agentId: string;

  beforeAll(async () => {
    application = await startTestApplication();
  });
  beforeEach(async () => {
    await deleteAllRecords(application);
    await saveUser(application, { email: 'admin@example.com', role: 'ADMIN' });
    agentId = (await saveUser(application, { email: 'agent@example.com', role: 'SUPPORT_AGENT' }))
      .id;
    adminCookie = await signIn(application, 'admin@example.com');
    agentCookie = await signIn(application, 'agent@example.com');
  });
  afterAll(() => application.close());

  const api = () => request(application.getHttpServer());

  it('lists users for an Admin, filtered by role, without password hashes', async () => {
    const everyone = await api().get('/api/users').set('Cookie', adminCookie).expect(200);
    const agents = await api()
      .get('/api/users?role=SUPPORT_AGENT')
      .set('Cookie', adminCookie)
      .expect(200);

    expect(userSchema.strict().array().parse(everyone.body)).toHaveLength(2);
    expect(userListSchema.parse(agents.body).map((user) => user.id)).toEqual([agentId]);
  });

  it('returns one user without the password hash', async () => {
    const response = await api()
      .get(`/api/users/${agentId}`)
      .set('Cookie', adminCookie)
      .expect(200);

    expect(userSchema.strict().parse(response.body).id).toBe(agentId);
  });

  it('creates a user who can then sign in', async () => {
    const response = await api()
      .post('/api/users')
      .set('Cookie', adminCookie)
      .send(newAgent)
      .expect(201);

    expect(userSchema.strict().parse(response.body).email).toBe(newAgent.email);
    await api()
      .post('/api/auth/login')
      .send({ email: newAgent.email, password: newAgent.password })
      .expect(200);
  });

  it('rejects an email that is already used, whatever its letter case', async () => {
    const response = await api()
      .post('/api/users')
      .set('Cookie', adminCookie)
      .send({ ...newAgent, email: 'AGENT@example.com' })
      .expect(409);

    expect(response.body.code).toBe('EMAIL_ALREADY_USED');
  });

  it('forbids every users endpoint to a Support Agent', async () => {
    const responses = await Promise.all([
      api().get('/api/users').set('Cookie', agentCookie),
      api().get(`/api/users/${agentId}`).set('Cookie', agentCookie),
      api().post('/api/users').set('Cookie', agentCookie).send(newAgent),
    ]);

    for (const response of responses) {
      expect(response.status).toBe(403);
      expect(response.body.code).toBe('ACTION_NOT_ALLOWED');
    }
  });

  it.each(['admin', 'agent'])(
    'tells a signed-in %s the id and name of every support agent, and nothing else',
    async (reader) => {
      const response = await api()
        .get('/api/users/agent-names')
        .set('Cookie', reader === 'admin' ? adminCookie : agentCookie)
        .expect(200);

      expect(response.body).toEqual([{ id: agentId, name: 'Test User' }]);
      expect(agentNameListSchema.parse(response.body)).toHaveLength(1);
    },
  );

  it('does not tell the agent names without a session', async () => {
    await api().get('/api/users/agent-names').expect(401);
  });

  it('hides internal details of an unexpected error', async () => {
    const listUsersUseCase = application.get(ListUsersUseCase, { strict: false });
    vi.spyOn(listUsersUseCase, 'execute').mockRejectedValueOnce(new Error('secret internals'));

    const response = await api().get('/api/users').set('Cookie', adminCookie).expect(500);

    expect(response.body).toEqual({
      code: 'INTERNAL_ERROR',
      message: 'Something went wrong on our side.',
      details: null,
    });
  });

  it('requires a session', async () => {
    await api().get('/api/users').expect(401);
  });

  it('answers 404 for an unknown user and 400 for a malformed id', async () => {
    const unknown = await api()
      .get(`/api/users/${UNKNOWN_USER_ID}`)
      .set('Cookie', adminCookie)
      .expect(404);
    const malformed = await api().get('/api/users/42').set('Cookie', adminCookie).expect(400);

    expect(unknown.body.code).toBe('USER_NOT_FOUND');
    expect(malformed.body.code).toBe('VALIDATION_FAILED');
  });
});
