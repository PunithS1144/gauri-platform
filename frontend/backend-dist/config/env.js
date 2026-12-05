import { z } from 'zod';
const envSchema = z.object({
    PORT: z.coerce.number().int().min(1).max(65535).default(4000),
    NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
    JWT_SECRET: z
        .string()
        .min(16)
        .default('gauri-super-secret-cyber-intelligence-key-2026'),
    DATABASE_URL: z.string().optional().default(''),
    FRONTEND_URL: z.string().optional().default(''),
    CORS_ORIGINS: z.string().optional().default(''),
    GEMINI_API_KEY: z.string().optional().default(''),
    OPENAI_API_KEY: z.string().optional().default(''),
    ANTHROPIC_API_KEY: z.string().optional().default(''),
    TWILIO_ACCOUNT_SID: z.string().optional().default(''),
    MSG91_AUTH_KEY: z.string().optional().default(''),
    FAST2SMS_API_KEY: z.string().optional().default(''),
    SENDGRID_API_KEY: z.string().optional().default(''),
});
const parsed = envSchema.safeParse(process.env);
if (!parsed.success) {
    console.warn('[ENV] Environment validation warnings:', parsed.error.flatten().fieldErrors);
}
export const envConfig = parsed.success
    ? parsed.data
    : {
        PORT: 4000,
        NODE_ENV: 'development',
        JWT_SECRET: 'gauri-super-secret-cyber-intelligence-key-2026',
        DATABASE_URL: '',
        GEMINI_API_KEY: '',
        OPENAI_API_KEY: '',
        ANTHROPIC_API_KEY: '',
        TWILIO_ACCOUNT_SID: '',
        MSG91_AUTH_KEY: '',
        FAST2SMS_API_KEY: '',
        SENDGRID_API_KEY: '',
    };
export function getEnvSecuritySummary() {
    return {
        envValidated: parsed.success,
        nodeEnv: envConfig.NODE_ENV,
        jwtSecretStrength: envConfig.JWT_SECRET.length >= 32 ? 'STRONG' : 'STANDARD',
        externalDatabaseConfigured: Boolean(envConfig.DATABASE_URL),
        secretsMasked: true,
        configuredProviders: {
            gemini: Boolean(envConfig.GEMINI_API_KEY),
            openai: Boolean(envConfig.OPENAI_API_KEY),
            anthropic: Boolean(envConfig.ANTHROPIC_API_KEY),
            twilio: Boolean(envConfig.TWILIO_ACCOUNT_SID),
            sendgrid: Boolean(envConfig.SENDGRID_API_KEY),
        },
    };
}
