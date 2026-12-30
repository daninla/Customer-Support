import { SetMetadata } from '@nestjs/common';

export const IS_PUBLIC_ROUTE = 'isPublicRoute';

/** Opens a route to visitors without a session. Every other route requires one. */
export const Public = () => SetMetadata(IS_PUBLIC_ROUTE, true);
