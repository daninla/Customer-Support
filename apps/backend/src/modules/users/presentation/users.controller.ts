import { Body, Controller, Get, Param, Post, Query } from '@nestjs/common';
import {
  createUserRequestSchema,
  listUsersQuerySchema,
  userIdParamsSchema,
  type CreateUserRequest,
  type ListUsersQuery,
  type User,
} from '@support-desk/shared';
import { AllowRoles } from '../../../common/roles.decorator.js';
import { toUserResponse } from '../../../common/user-response.mapper.js';
import { ZodValidationPipe } from '../../../common/zod-validation.pipe.js';
import { CreateUserUseCase } from '../application/create-user.use-case.js';
import { GetUserUseCase } from '../application/get-user.use-case.js';
import { ListUsersUseCase } from '../application/list-users.use-case.js';

@AllowRoles('ADMIN')
@Controller('users')
export class UsersController {
  constructor(
    private readonly listUsersUseCase: ListUsersUseCase,
    private readonly getUserUseCase: GetUserUseCase,
    private readonly createUserUseCase: CreateUserUseCase,
  ) {}

  @Get()
  async listUsers(
    @Query(new ZodValidationPipe(listUsersQuerySchema)) query: ListUsersQuery,
  ): Promise<User[]> {
    const users = await this.listUsersUseCase.execute(query);
    return users.map(toUserResponse);
  }

  @Get(':userId')
  async getUser(
    @Param(new ZodValidationPipe(userIdParamsSchema)) params: { userId: string },
  ): Promise<User> {
    return toUserResponse(await this.getUserUseCase.execute(params.userId));
  }

  @Post()
  async createUser(
    @Body(new ZodValidationPipe(createUserRequestSchema)) request: CreateUserRequest,
  ): Promise<User> {
    return toUserResponse(await this.createUserUseCase.execute(request));
  }
}
