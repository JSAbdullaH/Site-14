import { t } from "@/i18n";
﻿import { z } from "zod";

export const email = z
  .string()
  .trim()
  .toLowerCase()
  .email(t("validation.email"))
  .max(255);

export const newPassword = z
  .string()
  .min(10, t("validation.min10"))
  .max(128, t("validation.max128"));

export const sixDigitCode = z
  .string()
  .trim()
  .regex(/^\d{6}$/, t("validation.code"));

export const signinSchema = z.object({
  email,
  password: z.string().min(1, t("validation.password")).max(128),
});

export const codeSchema = z.object({
  email,
  code: sixDigitCode,
});

export const signupSchema = z.object({
  company_name: z.string().trim().min(2, t("validation.company")).max(150),
  commercial_registration: z.string().trim().max(50).optional(),
  full_name: z.string().trim().min(2, t("validation.fullName")).max(120),
  email,
  password: newPassword,
});

export const emailOnlySchema = z.object({ email });

export const resetPasswordSchema = z.object({
  token: z.string().trim().min(20, t("validation.invalidLink")).max(200, t("validation.invalidLink")),
  password: newPassword,
});

export const inviteSchema = z.object({
  full_name: z.string().trim().min(2, t("validation.theirName")).max(120),
  email,
  role: z.enum(["site_manager", "company_admin"]),
});

export const employeeSchema = z.object({
  full_name: z.string().trim().min(2, t("validation.theName")).max(120),
  job_category: z
    .string()
    .trim()
    .toLowerCase()
    .min(2, t("validation.job"))
    .max(60),
  employee_number: z
    .string()
    .trim()
    .max(30, t("validation.max30"))
    .optional()
    .transform((v) => v || undefined),
  site_id: z.string().uuid().optional().or(z.literal("").transform(() => undefined)),
  consent: z.boolean().optional(),
});

export const correctionSchema = z
  .object({
    field: z.enum(["first_seen", "last_seen", "worked_minutes"]),
    clock: z.string(),
    hours: z.string(),
    minutes: z.string(),
    reason: z.string().trim().min(5, t("validation.reason")).max(500, t("validation.max500")),
  })
  .superRefine((v, ctx) => {
    if (v.field === "worked_minutes") {
      const h = Number(v.hours || 0);
      const m = Number(v.minutes || 0);
      if (!Number.isInteger(h) || !Number.isInteger(m) || h < 0 || m < 0 || m > 59 || h * 60 + m > 1440) {
        ctx.addIssue({ code: "custom", path: ["hours"], message: t("validation.hours") });
      }
    } else if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(v.clock)) {
      ctx.addIssue({ code: "custom", path: ["clock"], message: t("validation.time") });
    }
  });

// Same rule as the backend: the serial printed on the device, compared upper-case.
export const deviceSerial = z
  .string()
  .trim()
  .toUpperCase()
  .min(3, t("validation.min3"))
  .max(64, t("validation.max64"))
  .regex(/^[A-Z0-9][A-Z0-9._:-]*$/, t("validation.serial"));

export type FieldErrors = Record<string, string>;

export function validate<T>(
  schema: z.ZodType<T>,
  value: unknown,
): { ok: true; data: T } | { ok: false; errors: FieldErrors } {
  const result = schema.safeParse(value);

  if (result.success) {
    return { ok: true, data: result.data };
  }

  const errors: FieldErrors = {};
  for (const issue of result.error.issues) {
    const key = String(issue.path[0] ?? "form");
    if (!errors[key]) errors[key] = issue.message;
  }

  return { ok: false, errors };
}