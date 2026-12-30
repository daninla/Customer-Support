import type { INestApplication } from '@nestjs/common';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import type { UserRole } from '@support-desk/shared';
import bcrypt from 'bcrypt';
import request from 'supertest';
import { AppModule } from '../../src/app.module.js';
import { configureApplication } from '../../src/configure-application.js';
import { PrismaService } from '../../src/database/prisma.service.js';
import { ensureIsTestDatabaseUrl } from './test-database-url.js';

export const TEST_PASSWORD = 'correct-password';

export async function startTestApplication(): Promise<INestApplication> {
  const testingModule = await Test.createTestingModule({ imports: [AppModule] }).compile();
  const application = testingModule.createNestApplication<NestExpressApplication>({
    logger: false,
  });
  configureApplication(application);
  await application.init();
  return application;
}

export async function deleteAllRecords(application: INestApplication): Promise<void> {
  ensureIsTestDatabaseUrl(process.env.DATABASE_URL!);
  const prisma = application.get(PrismaService, { strict: false });
  // Tickets take their comments and activity with them.
  await prisma.ticket.deleteMany();
  await prisma.user.deleteMany();
}

export async function saveUser(
  application: INestApplication,
  { role, email }: { role: UserRole; email: string },
) {
  return application.get(PrismaService, { strict: false }).user.create({
    data: { name: 'Test User', email, role, passwordHash: await bcrypt.hash(TEST_PASSWORD, 4) },
  });
}

/** Signs in through the API and returns the cookie to send with later requests. */
export async function signIn(application: INestApplication, email: string): Promise<string> {
  const response = await request(application.getHttpServer())
    .post('/api/auth/login')
    .send({ email, password: TEST_PASSWORD })
    .expect(200);
  return response.headers['set-cookie']![0]!.split(';')[0]!;
}
