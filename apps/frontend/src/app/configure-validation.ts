import { z } from 'zod';

// Zod otherwise probes `new Function`, which the Content-Security-Policy refuses and reports.
z.config({ jitless: true });
