import dotenv from 'dotenv';
import { z } from 'zod';

const envFile = process.env.NODE_ENV === 'production' ? '.env.production' : '.env.local';
dotenv.config({ path: envFile });

const envSchema = z.object({
  OPENROUTER_API_KEY: z.string().min(1, 'OPENROUTER_API_KEY is required'),
  OPENROUTER_MODEL: z.string().default('openai/gpt-4o-mini'),
  OPENROUTER_BASE_URL: z.string().url().default('https://openrouter.ai/api/v1'),
  OPENROUTER_TEMPERATURE: z.coerce.number().default(0),
  OPENROUTER_HTTP_REFERER: z.preprocess(
    (v) => (v === '' ? undefined : v),
    z.string().url().optional()
  ),
  OPENROUTER_APP_TITLE: z.preprocess(
    (v) => (v === '' ? undefined : v),
    z.string().min(1).optional()
  ),
  DUFFEL_ACCESS_TOKEN: z.string().min(1, 'DUFFEL_ACCESS_TOKEN is required'),
  DUFFEL_BASE_URL: z.string().url().default('https://api.duffel.com'),
  DUFFEL_API_VERSION: z.string().default('v2'),
});

export type AppEnv = z.infer<typeof envSchema>;

export function getEnv(): AppEnv {
  return envSchema.parse(process.env);
}
