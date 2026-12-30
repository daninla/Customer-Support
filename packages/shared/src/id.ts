import { z } from 'zod';

// A UUID may be written in either case, but stored ids are lower-case and are compared as text.
export const idSchema = z.uuid().toLowerCase();
