import { z } from 'zod';
import { emailSchema } from './email.js';
import { idSchema } from './id.js';
import { textSchema } from './text.js';
import { userRoleSchema } from './user-role.js';

export const MAXIMUM_PERSON_NAME_LENGTH = 100;
export const MINIMUM_PASSWORD_LENGTH = 8;
/** bcrypt ignores everything after this many bytes. */
export const MAXIMUM_PASSWORD_LENGTH_IN_BYTES = 72;

export const personNameSchema = textSchema.trim().min(1).max(MAXIMUM_PERSON_NAME_LENGTH);

export function isWithinPasswordByteLimit(password: string): boolean {
  return new TextEncoder().encode(password).length <= MAXIMUM_PASSWORD_LENGTH_IN_BYTES;
}

export const newPasswordSchema = z
  .string()
  .min(MINIMUM_PASSWORD_LENGTH)
  // Checked, not trimmed: spaces around other characters are part of the password.
  .refine((password) => password.trim().length > 0, 'Password cannot be only spaces.')
  .refine(
    isWithinPasswordByteLimit,
    `Password must be at most ${MAXIMUM_PASSWORD_LENGTH_IN_BYTES} bytes long.`,
  );

export const userSchema = z.object({
  id: z.uuid(),
  name: z.string(),
  email: z.string(),
  role: userRoleSchema,
  createdAt: z.iso.datetime(),
});

/** How another record points to a user: who it is, without their private details. */
export const userReferenceSchema = userSchema.pick({ id: true, name: true });

export const userListSchema = z.array(userSchema);

/** What every signed-in user may know about the support agents. */
export const agentNameListSchema = z.array(userReferenceSchema);

export const listUsersQuerySchema = z.object({ role: userRoleSchema.optional() });

export const userIdParamsSchema = z.object({ userId: idSchema });

export const createUserRequestSchema = z.object({
  name: personNameSchema,
  email: emailSchema,
  role: userRoleSchema,
  password: newPasswordSchema,
});

export type User = z.infer<typeof userSchema>;
export type UserReference = z.infer<typeof userReferenceSchema>;
export type ListUsersQuery = z.infer<typeof listUsersQuerySchema>;
export type CreateUserRequest = z.infer<typeof createUserRequestSchema>;
