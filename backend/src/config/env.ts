import dotenv from 'dotenv';
import { z } from 'zod';

dotenv.config();

const envSchema = z.object({
  PORT: z.coerce.number().default(4000),
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  CORS_ORIGIN: z.string().default('*'),
  DATABASE_URL: z.string().default('postgresql://postgres:postgres@localhost:5432/dukaanbuddy?schema=public'),
  JWT_SECRET: z.string().default('dukaanbuddy_dev_jwt_secret_min_32_characters_12345'),
  JWT_REFRESH_SECRET: z.string().default('dukaanbuddy_dev_jwt_refresh_secret_min_32_chars_12345'),
  JWT_EXPIRES_IN: z.coerce.number().default(3600),
  JWT_REFRESH_EXPIRES_IN: z.coerce.number().default(2592000),
  MODELS_SERVICE_URL: z.string().default('http://localhost:8000'),
  MODELS_SERVICE_API_KEY: z.string().default('dukaanbuddy_shared_internal_secret_change_in_prod'),
  RATE_LIMIT_WINDOW_MS: z.coerce.number().default(900000),
  RATE_LIMIT_MAX_REQUESTS_PER_IP: z.coerce.number().default(300),
  RATE_LIMIT_PARSE_MAX_PER_MINUTE: z.coerce.number().default(60),
});

export const env = envSchema.parse(process.env);
