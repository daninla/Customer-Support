import { type CanActivate, type ExecutionContext, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { UserRole } from '@support-desk/shared';
import type { AuthenticatedRequest } from './authenticated-request.js';
import { ActionNotAllowedError } from './domain/access.errors.js';
import { ALLOWED_ROLES } from './roles.decorator.js';

/** Runs after `AuthGuard` and enforces `@AllowRoles`. */
@Injectable()
export class RoleGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const allowedRoles = this.reflector.getAllAndOverride<UserRole[] | undefined>(ALLOWED_ROLES, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (!allowedRoles) return true;

    const { currentUser } = context.switchToHttp().getRequest<AuthenticatedRequest>();
    if (!currentUser || !allowedRoles.includes(currentUser.role)) throw new ActionNotAllowedError();
    return true;
  }
}
