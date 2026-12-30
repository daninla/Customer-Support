import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { JwtModule } from '@nestjs/jwt';
import { AuthGuard } from '../../common/auth.guard.js';
import { RoleGuard } from '../../common/role.guard.js';
import { SESSION_LIFETIME_IN_SECONDS } from '../../common/session.js';
import { readEnvironment } from '../../config/environment.js';
import { UsersModule } from '../users/users.module.js';
import { GetSignedInUserUseCase } from './application/get-signed-in-user.use-case.js';
import { SignInUseCase } from './application/sign-in.use-case.js';
import { AuthController } from './presentation/auth.controller.js';

@Module({
  imports: [
    UsersModule,
    JwtModule.registerAsync({
      useFactory: () => ({
        secret: readEnvironment().JWT_SECRET,
        signOptions: { algorithm: 'HS256', expiresIn: SESSION_LIFETIME_IN_SECONDS },
        verifyOptions: { algorithms: ['HS256'] },
      }),
    }),
  ],
  controllers: [AuthController],
  providers: [
    SignInUseCase,
    GetSignedInUserUseCase,
    // These protect every route of the application, in this order.
    { provide: APP_GUARD, useClass: AuthGuard },
    { provide: APP_GUARD, useClass: RoleGuard },
  ],
})
export class AuthModule {}
