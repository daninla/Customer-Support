import { z } from 'zod';

// Anyone can read this value in the repository, so tokens signed with it could be forged.
const EXAMPLE_JWT_SECRET = 'replace-me-with-a-random-secret-of-32-characters';

const environmentSchema = z.object({
  DATABASE_URL: z.url(),
  JWT_SECRET: z
    .string()
    .min(32)
    .refine(
      (secret) => secret !== EXAMPLE_JWT_SECRET,
      'Replace the example value with a random secret.',
    ),
  PORT: z.coerce.number().int().positive().default(3000),
  LOGIN_ATTEMPTS_PER_MINUTE: z.coerce.number().int().positive().default(10),
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
});

export type Environment = z.infer<typeof environmentSchema>;

/** Stops the application at start when a variable is missing, instead of failing on first use. */
export function readEnvironment(variables: NodeJS.ProcessEnv = process.env): Environment {
  return environmentSchema.parse(variables);
}
