import { z } from "zod";

/** Contract from the backend's /api/schema/ (Sarkor API 1.0.0). Only fields that exist there. */
export const PHONE_PATTERN = /^\+992\d{9}$/;
export const OTP_LENGTH = 6;
export const OTP_PATTERN = /^\d{6}$/;
export const NAME_MAX = 100;

const language = z.enum(["tg", "ru"]);
/** Confirmed by the backend team: a string, one of these five values. */
export const trustLevel = z.enum(["newbie", "profile_filled", "verified", "reliable", "caution"]);

/** POST /auth/otp/request */
export const otpRequestSchema = z.object({ phone: z.string().regex(PHONE_PATTERN) });
/** POST /auth/otp/verify */
export const otpVerifySchema = otpRequestSchema.extend({ code: z.string().regex(OTP_PATTERN) });

/** PATCH /me. Unknown keys are refused, so nothing undocumented reaches the backend. */
export const mePatchSchema = z
  .strictObject({
    name: z.string().trim().min(1).max(NAME_MAX),
    language,
    is_customer: z.boolean(),
    is_executor: z.boolean(),
  })
  .partial();

/** Fields that the schema doesn't list as required may be missing from a response. */
const userBase = z.object({
  id: z.number(),
  phone: z.string(),
  name: z.string().default(""),
  language: language.optional(),
  is_customer: z.boolean().default(false),
  is_executor: z.boolean().default(false),
});

export const authUserSchema = userBase.extend({ trust_level: trustLevel.optional() });

export const meSchema = userBase.extend({
  trust_level: trustLevel,
  date_joined: z.string(),
  profile_completeness: z
    .object({ percent: z.number(), missing: z.array(z.string()) })
    .nullable(),
});

export const authTokensSchema = z.object({
  access: z.string().min(1),
  refresh: z.string().min(1),
  is_new: z.boolean(),
  user: authUserSchema,
});

export const tokenRefreshSchema = z.object({
  access: z.string().min(1),
  refresh: z.string().min(1),
});

export const otpRequestResponseSchema = z.object({ detail: z.string() });

const slug = z.string().max(50).regex(/^[-a-zA-Z0-9_]+$/);

/** GET /categories */
export const categoriesSchema = z.array(
  z.object({
    id: z.int(),
    slug,
    name: z.string(),
    icon: z.string().max(50).optional(),
    parent: z.int().nullable().optional(),
  }),
);

/** GET /districts */
export const districtsSchema = z.array(z.object({ id: z.int(), slug, name: z.string() }));

/**
 * GET /me/executor-profile. Only four fields are required by the contract; the others have no
 * defaults here, so a missing value is never mistaken for an empty one.
 */
export const executorProfileSchema = z.object({
  categories: z.array(z.int()).optional(),
  districts: z.array(z.int()).optional(),
  photo: z.url().nullable().optional(),
  about: z.string().max(1000).optional(),
  experience_years: z.int().min(0).max(32767).nullable().optional(),
  available_now: z.boolean().optional(),
  /** A decimal sent as text, e.g. "4.50". */
  rating: z.string().regex(/^-?\d{0,1}(?:\.\d{0,2})?$/),
  reviews_count: z.int(),
  completed_count: z.int(),
  portfolio: z.array(
    z.object({ id: z.int(), image: z.url(), created_at: z.iso.datetime({ offset: true }) }),
  ),
});

/** What our own /api/auth/otp/verify gives the browser: never the tokens. */
export const verifyResultSchema = authTokensSchema.pick({ is_new: true, user: true });

export type Me = z.infer<typeof meSchema>;
export type MePatch = z.infer<typeof mePatchSchema>;
export type VerifyResult = z.infer<typeof verifyResultSchema>;
export type Tokens = z.infer<typeof tokenRefreshSchema>;
