import { Body, Controller, Get, HttpCode, HttpStatus, Post, Res, UseGuards } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ThrottlerGuard } from '@nestjs/throttler';
import {
  loginRequestSchema,
  type CurrentUserResponse,
  type LoginRequest,
} from '@support-desk/shared';
import { SignedInUser } from '../../../common/current-user.decorator.js';
import type { CurrentUser } from '../../../common/domain/current-user.js';
import { Public } from '../../../common/public.decorator.js';
import {
  getSessionCookieOptions,
  SESSION_COOKIE_NAME,
  SESSION_LIFETIME_IN_SECONDS,
  type SessionTokenPayload,
} from '../../../common/session.js';
import { toUserResponse } from '../../../common/user-response.mapper.js';
import { ZodValidationPipe } from '../../../common/zod-validation.pipe.js';
import { GetSignedInUserUseCase } from '../application/get-signed-in-user.use-case.js';
import { SignInUseCase } from '../application/sign-in.use-case.js';

interface CookieResponse {
  cookie(name: string, value: string, options: object): void;
  clearCookie(name: string, options: object): void;
}

@Controller('auth')
export class AuthController {
  constructor(
    private readonly signInUseCase: SignInUseCase,
    private readonly getSignedInUserUseCase: GetSignedInUserUseCase,
    private readonly jwtService: JwtService,
  ) {}

  @Public()
  // Slows down password guessing.
  @UseGuards(ThrottlerGuard)
  @Post('login')
  @HttpCode(HttpStatus.OK)
  async login(
    @Body(new ZodValidationPipe(loginRequestSchema)) credentials: LoginRequest,
    @Res({ passthrough: true }) response: CookieResponse,
  ): Promise<CurrentUserResponse> {
    const user = await this.signInUseCase.execute(credentials);
    const tokenPayload: SessionTokenPayload = { sub: user.id, role: user.role };

    response.cookie(SESSION_COOKIE_NAME, await this.jwtService.signAsync(tokenPayload), {
      ...getSessionCookieOptions(),
      maxAge: SESSION_LIFETIME_IN_SECONDS * 1000,
    });
    return toUserResponse(user);
  }

  @Public()
  @Post('logout')
  @HttpCode(HttpStatus.NO_CONTENT)
  logout(@Res({ passthrough: true }) response: CookieResponse): void {
    response.clearCookie(SESSION_COOKIE_NAME, getSessionCookieOptions());
  }

  @Get('me')
  async getCurrentUser(@SignedInUser() currentUser: CurrentUser): Promise<CurrentUserResponse> {
    return toUserResponse(await this.getSignedInUserUseCase.execute(currentUser));
  }
}
