import { z } from "zod";

/** Server-only configuration. Never import this module into client components. */
const optionalUrl = z.union([z.literal(""), z.string().url()]).optional();
const optionalAdmin=(min:number)=>z.preprocess(v=>v===""?undefined:v,z.string().min(min).optional());
const schema = z.object({
  AUTH_SECRET: z.string().min(32).optional(),
  ADMIN_USERNAME: optionalAdmin(3),
  ADMIN_PASSWORD: optionalAdmin(12),
  ADMIN_SESSION_SECRET: optionalAdmin(32),
  NEXT_PUBLIC_APP_URL: optionalUrl,
  PORT: z.coerce.number().int().min(1).max(65535).optional(),
  DATABASE_URL: optionalUrl,
  DATABASE_URL_POOLED: optionalUrl,
  NEON_AUTH_BASE_URL: z.string().optional(),
  AWS_ENDPOINT_URL_S3: optionalUrl,
  AWS_ACCESS_KEY_ID: z.string().optional(),
  AWS_SECRET_ACCESS_KEY: z.string().optional(),
  AWS_REGION: z.string().optional(),
  S3_BUCKET: z.string().optional(),
  NEON_REALTIME_URL: optionalUrl,
  NEON_REALTIME_SECRET: z.string().optional(),
  RESEND_API_KEY: z.string().optional(),
  EMAIL_FROM: z.string().optional(),
  EMAIL_REPLY_TO: z.string().optional(),
});

export function getEnv() {
  const result = schema.safeParse(process.env);
  if (!result.success) {
    const names = result.error.issues.map(i => i.path.join(".")).join(", ");
    throw new Error(`Invalid environment configuration for: ${names}. Check .env.example.`);
  }
  const env = result.data;
  if (process.env.NODE_ENV === "production") {
    if (!env.AUTH_SECRET) throw new Error("AUTH_SECRET must be at least 32 characters in production.");
    if (!env.DATABASE_URL && !env.DATABASE_URL_POOLED && !(process.env.FORMBOX_LOCAL_TEST === "1" && !process.env.VERCEL)) throw new Error("DATABASE_URL is required in production.");
  }
  return env;
}

export function integrationsConfigured() {
  const e = getEnv();
  return {
    database: Boolean(e.DATABASE_URL || e.DATABASE_URL_POOLED),
    authentication: Boolean(e.AUTH_SECRET),
    objectStorage: Boolean(e.AWS_ENDPOINT_URL_S3 && e.AWS_ACCESS_KEY_ID && e.AWS_SECRET_ACCESS_KEY && e.AWS_REGION && e.S3_BUCKET),
    realtime: Boolean(e.NEON_REALTIME_URL && e.NEON_REALTIME_SECRET),
    managedAuth: Boolean(e.NEON_AUTH_BASE_URL && !e.NEON_AUTH_BASE_URL.includes("<")),
    email: Boolean(e.RESEND_API_KEY && e.EMAIL_FROM),
  };
}
