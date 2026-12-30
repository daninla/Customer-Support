import { z } from 'zod';
import { emailSchema } from './email.js';
import { isWithinPasswordByteLimit, userSchema } from './user.js';

// No minimum length here: sign-in must not reveal the password rules. The byte limit stays,
// because bcrypt would otherwise accept a longer password that only starts correctly.
export const loginRequestSchema = z.object({
  email: emailSchema,
  password: z.string().min(1).refine(isWithinPasswordByteLimit, 'Password is too long.'),
});

/** Response of `POST /auth/login` and `GET /auth/me`. */
export const currentUserResponseSchema = userSchema;

export type LoginRequest = z.infer<typeof loginRequestSchema>;
export type CurrentUserResponse = z.infer<typeof currentUserResponseSchema>;
