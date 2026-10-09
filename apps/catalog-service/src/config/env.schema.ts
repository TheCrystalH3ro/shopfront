import z from "zod";

export const envSchema = z.object({
    PORT: z.coerce.number().default(3000),
    DATABASE_URL: z.string().min(1),
    RABBITMQ_URL: z.string().min(1)
});

export type Env = z.infer<typeof envSchema>;

export function validate(config: Record<string, unknown>): Env
{
    const result = envSchema.safeParse(config);

    if (!result.success)
    {
        const details = result.error.issues
            .map((issue) => ` - ${issue.path.join('.')}: ${issue.message}`)
            .join('\n');

        throw new Error(`Invalid enviroment configuration:\n${details}`);
    }

    return result.data;
}