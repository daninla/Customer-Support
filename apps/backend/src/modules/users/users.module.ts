import { Module } from '@nestjs/common';
import { DatabaseModule } from '../../database/database.module.js';
import { CreateUserUseCase } from './application/create-user.use-case.js';
import { GetUserUseCase } from './application/get-user.use-case.js';
import { ListAgentNamesUseCase } from './application/list-agent-names.use-case.js';
import { ListUsersUseCase } from './application/list-users.use-case.js';
import { PASSWORD_HASHER } from './domain/password-hasher.js';
import { USER_REPOSITORY } from './domain/user.repository.js';
import { BcryptPasswordHasher } from './infrastructure/bcrypt-password-hasher.js';
import { PrismaUserRepository } from './infrastructure/prisma-user.repository.js';
import { UsersController } from './presentation/users.controller.js';

@Module({
  imports: [DatabaseModule],
  controllers: [UsersController],
  providers: [
    ListUsersUseCase,
    ListAgentNamesUseCase,
    GetUserUseCase,
    CreateUserUseCase,
    { provide: USER_REPOSITORY, useClass: PrismaUserRepository },
    { provide: PASSWORD_HASHER, useClass: BcryptPasswordHasher },
  ],
  exports: [USER_REPOSITORY, PASSWORD_HASHER],
})
export class UsersModule {}
