import { SetMetadata } from '@nestjs/common';
import type { UserRole } from '@support-desk/shared';

export const ALLOWED_ROLES = 'allowedRoles';

export const AllowRoles = (...roles: UserRole[]) => SetMetadata(ALLOWED_ROLES, roles);
