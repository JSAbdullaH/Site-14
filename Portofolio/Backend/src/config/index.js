require('dotenv').config({ quiet: true });
const { z } = require('zod');

const bool = (fallback) =>
  z
    .enum(['true', 'false'])
    .default(fallback)
    .transform((v) => v === 'true');

const schema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(4000),
  DATABASE_URL: z.string().min(1),
  APP_URL: z.string().url().default('http://localhost:5173'),
  CORS_ORIGINS: z
    .string()
    .optional()
    .transform((v) => (v || '').split(',').map((o) => o.trim().replace(/\/$/, '')).filter(Boolean)),
  TRUST_PROXY: z
    .string()
    .optional()
    .transform((v) => {
      if (!v || v === 'false') return false;
      if (v === 'true') return true;
      return /^\d+$/.test(v) ? Number(v) : v;
    }),
  COOKIE_SAMESITE: z.enum(['strict', 'lax', 'none']).default('strict'),

  JWT_ACCESS_SECRET: z.string().min(32, 'JWT_ACCESS_SECRET must be at least 32 characters'),
  JWT_ACCESS_TTL_SECONDS: z.coerce.number().int().positive().default(900),
  REFRESH_TOKEN_TTL_DAYS: z.coerce.number().int().positive().default(7),

  REQUIRE_EMAIL_VERIFICATION: bool('true'),
  LOGIN_MAX_FAILURES: z.coerce.number().int().positive().default(5),
  LOGIN_LOCK_MINUTES: z.coerce.number().int().positive().default(15),

  LOGIN_OTP_TTL_MINUTES: z.coerce.number().int().positive().default(5),
  LOGIN_OTP_RESEND_SECONDS: z.coerce.number().int().positive().default(60),
  OTP_MAX_ATTEMPTS: z.coerce.number().int().positive().default(5),
  // Test accounts (comma separated) that register and sign in with the password alone,
  // no emailed code: for app review and demos. Keep it empty on a real deployment.
  OTP_EXEMPT_EMAILS: z
    .string()
    .default('')
    .transform((v) => v.split(',').map((e) => e.trim().toLowerCase()).filter(Boolean)),
  EMAIL_VERIFY_TTL_MINUTES: z.coerce.number().int().positive().default(5),
  EMAIL_VERIFY_RESEND_SECONDS: z.coerce.number().int().positive().default(60),
  PASSWORD_RESET_TTL_MINUTES: z.coerce.number().int().positive().default(60),
  INVITATION_TTL_HOURS: z.coerce.number().int().positive().default(72),

  SMTP_HOST: z.string().optional(),
  SMTP_PORT: z.coerce.number().int().positive().default(587),
  SMTP_SECURE: bool('false'),
  SMTP_USER: z.string().optional(),
  SMTP_PASS: z.string().optional(),
  MAIL_FROM: z.string().default('SITE14 <no-reply@site14.local>'),
  // Resend API key (re_...). When set, email goes through Resend's HTTPS API instead of SMTP.
  RESEND_API_KEY: z.string().trim().optional().transform((v) => v || undefined),

  PLATFORM_JWT_SECRET: z.string().min(32, 'PLATFORM_JWT_SECRET must be at least 32 characters').optional(),
  PLATFORM_JWT_TTL_SECONDS: z.coerce.number().int().positive().default(3600),
  PAIRING_TTL_MINUTES: z.coerce.number().int().min(1).max(60).default(10),
  VAT_PERCENT: z.coerce.number().min(0).max(100).default(15),
  DEVICE_OFFLINE_MINUTES: z.coerce.number().int().min(1).max(120).default(3),
  CHROME_PATH: z.string().trim().optional().transform((v) => v || undefined),
  // IndoorAtlas API key with the Positioning API scope: reads a site's floor plans for the live map.
  // The company a visitor sees after entering their email on /visit (the marketing QR code).
  // Visitors get the read-only "viewer" role. Leave empty to turn visitor access off.
  DEMO_COMPANY_ID: z.string().trim().optional().transform((v) => v || undefined).pipe(z.string().uuid().optional()),
  INDOORATLAS_API_KEY: z.string().trim().optional().transform((v) => v || undefined),
});

const parsed = schema.safeParse(process.env);
if (!parsed.success) {
  const details = parsed.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('\n  ');
  throw new Error(`Invalid environment configuration:\n  ${details}`);
}

module.exports = parsed.data;
