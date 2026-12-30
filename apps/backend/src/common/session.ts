import type { Logger } from '@nestjs/common';
import { userRoleSchema } from '@support-desk/shared';
import { z } from 'zod';
import { readEnvironment } from '../config/environment.js';

export const SESSION_COOKIE_NAME = 'support_desk_session';

const SESSION_LIFETIME_IN_HOURS = 8;
export const SESSION_LIFETIME_IN_SECONDS = SESSION_LIFETIME_IN_HOURS * 60 * 60;

/** What the signed token inside the session cookie says. */
export const sessionTokenPayloadSchema = z.object({ sub: z.uuid(), role: userRoleSchema });
export type SessionTokenPayload = z.infer<typeof sessionTokenPayloadSchema>;

/** Setting and clearing the cookie must use the same options, or the browser keeps it. */
export function getSessionCookieOptions() {
  return {
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    secure: readEnvironment().NODE_ENV === 'production',
  } as const;
}

export function warnWhenSessionCookieIsNotSecure(logger: Logger): void {
  if (getSessionCookieOptions().secure) return;
  logger.warn(
    'The session cookie is not Secure, so it can travel over plain HTTP. ' +
      'Set NODE_ENV=production on a server that is reachable through HTTPS.',
  );
}
