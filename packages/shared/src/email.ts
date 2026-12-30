import { z } from 'zod';

export const MAXIMUM_EMAIL_LENGTH = 254;

// Normalised before it is validated, so that surrounding spaces do not make an address invalid.
export const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .pipe(z.email().max(MAXIMUM_EMAIL_LENGTH));
