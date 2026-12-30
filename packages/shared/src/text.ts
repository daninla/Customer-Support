import { z } from 'zod';

// PostgreSQL cannot store the null character, so it has to be refused before it gets there.
export const textSchema = z
  .string()
  .refine((text) => !text.includes('\u0000'), 'Text cannot contain the null character.');
