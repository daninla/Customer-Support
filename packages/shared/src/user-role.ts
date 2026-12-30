import { z } from 'zod';

export const userRoleSchema = z.enum(['ADMIN', 'SUPPORT_AGENT']);
export type UserRole = z.infer<typeof userRoleSchema>;
