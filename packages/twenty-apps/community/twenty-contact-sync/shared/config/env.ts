import { z } from 'zod';

const EnvSchema = z.object({
  APP_PORT: z
    .string()
    .default('3100')
    .transform((v) => parseInt(v, 10)),
  REDIS_URL: z.string().default('redis://localhost:6379'),
  TWENTY_GRAPHQL_URL: z
    .string()
    .default('http://localhost:3000/graphql'),
  TWENTY_API_KEY: z.string().min(1, 'TWENTY_API_KEY is required'),
  LOG_LEVEL: z
    .enum(['trace', 'debug', 'info', 'warn', 'error', 'fatal'])
    .default('info'),
  // Chatwoot
  CHATWOOT_BASE_URL: z.string().default(''),
  CHATWOOT_ACCOUNT_ID: z.string().default(''),
  CHATWOOT_API_TOKEN: z.string().default(''),
  CHATWOOT_WEBHOOK_SECRET: z.string().default(''),
  CHATWOOT_WEBHOOK_URL: z.string().default(''),
  // Ghost
  GHOST_BASE_URL: z.string().default(''),
  GHOST_ADMIN_API_KEY: z.string().default(''),
  GHOST_WEBHOOK_SECRET: z.string().default(''),
  GHOST_WEBHOOK_URL: z.string().default(''),
});

export type Config = z.infer<typeof EnvSchema>;

let _config: Config | undefined;

export function loadConfig(): Config {
  if (_config) return _config;
  const result = EnvSchema.safeParse(process.env);
  if (!result.success) {
    const issues = result.error.issues
      .map((i) => `  ${i.path.join('.')}: ${i.message}`)
      .join('\n');
    throw new Error(`Invalid environment configuration:\n${issues}`);
  }
  _config = result.data;
  return _config;
}

// Convenience re-export so callers can do: import { config } from '...'
export const config = new Proxy({} as Config, {
  get(_target, prop: string) {
    return loadConfig()[prop as keyof Config];
  },
});
