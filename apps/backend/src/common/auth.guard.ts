import { type CanActivate, type ExecutionContext, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import type { AuthenticatedRequest } from './authenticated-request.js';
import { NotAuthenticatedError } from './domain/access.errors.js';
import type { CurrentUser } from './domain/current-user.js';
import { IS_PUBLIC_ROUTE } from './public.decorator.js';
import { SESSION_COOKIE_NAME, sessionTokenPayloadSchema } from './session.js';

@Injectable()
export class AuthGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly jwtService: JwtService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const isPublicRoute = this.reflector.getAllAndOverride<boolean | undefined>(IS_PUBLIC_ROUTE, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (isPublicRoute) return true;

    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    request.currentUser = await this.readUserFromSessionToken(request.cookies[SESSION_COOKIE_NAME]);
    return true;
  }

  private async readUserFromSessionToken(sessionToken: unknown): Promise<CurrentUser> {
    if (typeof sessionToken !== 'string') throw new NotAuthenticatedError();
    try {
      const verifiedPayload: object = await this.jwtService.verifyAsync(sessionToken);
      const { sub, role } = sessionTokenPayloadSchema.parse(verifiedPayload);
      return { id: sub, role };
    } catch {
      throw new NotAuthenticatedError();
    }
  }
}
