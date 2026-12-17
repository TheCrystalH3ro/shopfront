import z from 'zod';

export const envSchema = z.object({
  PORT: z.coerce.number().int().positive().default(3004),
  DATABASE_URL: z.string().min(1),
  RABBITMQ_URL: z.string().min(1),
  OUTBOX_POLL_MS: z.coerce.number().int().min(100).default(1000),
  CONSUMER_MAX_ATTEMPTS: z.coerce.number().int().min(1).default(3),
  CONSUMER_RETRY_DELAY_MS: z.coerce.number().int().min(100).default(5000),
  PAYMENT_DECLINE_ABOVE_CENTS: z.coerce.number().int().positive().default(20000)
});

export type Env = z.infer<typeof envSchema>;

export function validate(config: Record<string, unknown>): Env {
  const result = envSchema.safeParse(config);

  if (!result.success) {
    const details = result.error.issues
      .map((issue) => ` - ${issue.path.join('.')}: ${issue.message}`)
      .join('\n');

    throw new Error(`Invalid enviroment configuration:\n${details}`);
  }

  return result.data;
}
