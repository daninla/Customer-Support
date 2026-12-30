import { Injectable } from '@nestjs/common';
import type { UserReference, UserRole } from '@support-desk/shared';
import { PrismaService } from '../../../database/prisma.service.js';
import { Prisma } from '../../../generated/client.js';
import { EmailAlreadyUsedError } from '../domain/user.errors.js';
import type { NewUser, UserRepository } from '../domain/user.repository.js';
import type { User, UserWithPasswordHash } from '../domain/user.js';

const PUBLIC_USER_FIELDS = {
  id: true,
  name: true,
  email: true,
  role: true,
  createdAt: true,
} satisfies Prisma.UserSelect;

const UNIQUE_CONSTRAINT_VIOLATION_CODE = 'P2002';

@Injectable()
export class PrismaUserRepository implements UserRepository {
  constructor(private readonly prisma: PrismaService) {}

  findAll({ role }: { role?: UserRole }): Promise<User[]> {
    return this.prisma.user.findMany({
      where: { role },
      select: PUBLIC_USER_FIELDS,
      orderBy: [{ createdAt: 'desc' }, { id: 'asc' }],
    });
  }

  findAgentNames(): Promise<UserReference[]> {
    return this.prisma.user.findMany({
      where: { role: 'SUPPORT_AGENT' },
      select: { id: true, name: true },
      orderBy: [{ name: 'asc' }, { id: 'asc' }],
    });
  }

  findById(userId: string): Promise<User | null> {
    return this.prisma.user.findUnique({ where: { id: userId }, select: PUBLIC_USER_FIELDS });
  }

  findByEmailForSignIn(email: string): Promise<UserWithPasswordHash | null> {
    return this.prisma.user.findUnique({
      where: { email },
      select: { ...PUBLIC_USER_FIELDS, passwordHash: true },
    });
  }

  async create(newUser: NewUser): Promise<User> {
    try {
      return await this.prisma.user.create({ data: newUser, select: PUBLIC_USER_FIELDS });
    } catch (error) {
      // Email is the only unique value a new user brings. Checking first would not be enough:
      // two requests could both pass the check.
      const isEmailTaken =
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === UNIQUE_CONSTRAINT_VIOLATION_CODE;
      if (isEmailTaken) throw new EmailAlreadyUsedError();
      throw error;
    }
  }
}
