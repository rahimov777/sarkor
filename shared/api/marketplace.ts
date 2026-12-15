import { z } from "zod";
import { trustLevel } from "./schemas";

/**
 * Marketplace resources, taken field by field from the backend's /api/schema/ (Sarkor API 1.0.0).
 * Fields the schema doesn't list as required are optional here and get no defaults, so a missing
 * value is never mistaken for an empty one. Money comes as decimal text ("150.00").
 */

const decimal = z.string().regex(/^-?\d+(?:\.\d+)?$/);
const dateTime = z.iso.datetime({ offset: true });
const url = z.url();

export const taskTypeSchema = z.enum(["urgent", "one_off", "delivery"]);
export const taskStatusSchema = z.enum([
  "open",
  "assigned",
  "in_progress",
  "completed",
  "closed",
  "cancelled",
]);
export const timingSchema = z.enum(["urgent", "today", "scheduled"]);

const category = z.object({
  id: z.int(),
  slug: z.string(),
  name: z.string(),
  icon: z.string().optional(),
  parent: z.int().nullable().optional(),
});
const district = z.object({ id: z.int(), slug: z.string(), name: z.string() });

/** Customer or executor as a task shows them. */
export const taskUserSchema = z.object({ id: z.int(), name: z.string(), trust_level: trustLevel });

export const taskPhotoSchema = z.object({ id: z.int(), image: url });

export const taskSchema = z.object({
  id: z.int(),
  type: taskTypeSchema.optional(),
  status: taskStatusSchema.optional(),
  category,
  description: z.string(),
  photos: z.array(taskPhotoSchema),
  voice: url.nullable().optional(),
  district,
  /** Confirmed: null for anyone but the customer and the selected executor. */
  address: z.string().nullable().optional(),
  latitude: decimal.nullable().optional(),
  longitude: decimal.nullable().optional(),
  timing: timingSchema.optional(),
  scheduled_at: dateTime.nullable().optional(),
  budget: decimal.nullable().optional(),
  customer: taskUserSchema,
  executor: taskUserSchema.nullable(),
  responses_count: z.int(),
  is_mine: z.boolean(),
  created_at: dateTime,
});

/** Cursor pages: `next` is the backend's own URL; only its `cursor` parameter is used. */
export const pageOf = <T extends z.ZodType>(item: T) =>
  z.object({
    next: z.string().nullable().optional(),
    previous: z.string().nullable().optional(),
    results: z.array(item),
  });

export const taskPageSchema = pageOf(taskSchema);

export const responseSchema = z.object({
  id: z.int(),
  price: decimal,
  comment: z.string().optional(),
  status: z.enum(["pending", "accepted", "rejected", "no_show"]),
  created_at: dateTime,
});
/**
 * GET /tasks/{id}/responses: a plain array (not paged), confirmed by the backend team. Each offer
 * carries the executor's public card. The customer sees every offer, an executor only their own.
 */
export const offerExecutorSchema = z.object({
  id: z.int(),
  name: z.string(),
  rating: decimal.nullable().optional(),
  trust_level: trustLevel,
  photo: url.nullable().optional(),
  reviews_count: z.int().optional(),
  completed_count: z.int().optional(),
});
export const offerSchema = responseSchema.extend({ executor: offerExecutorSchema });
export const offerListSchema = z.array(offerSchema);

export const publicExecutorSchema = z.object({
  id: z.int(),
  name: z.string(),
  trust_level: trustLevel,
  photo: url.nullable().optional(),
  about: z.string().optional(),
  experience_years: z.int().nullable().optional(),
  categories: z.array(category),
  districts: z.array(district),
  rating: decimal.optional(),
  reviews_count: z.int().optional(),
  completed_count: z.int().optional(),
  portfolio: z.array(z.object({ id: z.int(), image: url, created_at: dateTime })),
});

export const reviewSchema = z.object({
  id: z.int(),
  task: z.int(),
  author: taskUserSchema,
  rating: z.int(),
  text: z.string().optional(),
  created_at: dateTime,
});
export const reviewPageSchema = pageOf(reviewSchema);

export const conversationSchema = z.object({
  id: z.int(),
  task_id: z.int(),
  task_response: z.int().nullable().optional(),
  vacancy_application: z.int().nullable().optional(),
  customer: z.int(),
  executor: z.int(),
  /** Untyped in the contract. */
  last_message: z.unknown().nullable(),
  unread_count: z.int(),
  updated_at: dateTime,
});

export const messageSchema = z.object({
  id: z.int(),
  author: z.int(),
  text: z.string().optional(),
  photo: url.nullable().optional(),
  is_masked: z.boolean(),
  read_at: dateTime.nullable(),
  created_at: dateTime,
});
export const messagePageSchema = pageOf(messageSchema);

export const notificationKindSchema = z.enum([
  "urgent_task",
  "new_response",
  "selected",
  "chat_message",
  "delivery_status",
  "verification",
  "vacancy",
]);
export const notificationSchema = z.object({
  id: z.int(),
  kind: notificationKindSchema,
  title: z.string(),
  body: z.string().optional(),
  data: z.unknown().optional(),
  read_at: dateTime.nullable().optional(),
  created_at: dateTime,
});
export const notificationPageSchema = pageOf(notificationSchema);

export const complaintReasonSchema = z.enum([
  "fraud",
  "no_show",
  "bad_work",
  "rude",
  "fake",
  "prohibited",
  "other",
]);
export const complaintSchema = z.object({
  id: z.int(),
  target_user: z.int().nullable().optional(),
  task: z.int().nullable().optional(),
  vacancy: z.int().nullable().optional(),
  reason: complaintReasonSchema,
  text: z.string().optional(),
  status: z.enum(["new", "confirmed", "rejected"]),
  resolution: z.string(),
  created_at: dateTime,
});

export const vacancyScheduleSchema = z.enum(["full_day", "shift", "part_time"]);
export const vacancySchema = z.object({
  id: z.int(),
  template: z.int().nullable().optional(),
  title: z.string().optional(),
  salary: decimal.nullable().optional(),
  district,
  schedule: vacancyScheduleSchema,
  description: z.string().optional(),
  requirements: z.string().optional(),
  status: z.enum(["active", "closed"]),
  expires_at: dateTime,
  employer_name: z.string(),
  applications_count: z.int(),
  created_at: dateTime,
});
export const vacancyPageSchema = pageOf(vacancySchema);
export const vacancyTemplatesSchema = z.array(
  z.object({ id: z.int(), slug: z.string(), name: z.string() }),
);

export const applicationSchema = z.object({
  id: z.int(),
  vacancy: z.int(),
  vacancy_title: z.string(),
  cover_text: z.string().optional(),
  status: z.enum(["new", "invited", "rejected"]),
  created_at: dateTime,
});
export const applicationPageSchema = pageOf(applicationSchema);

export const deliverySchema = z.object({
  id: z.int(),
  task_id: z.int(),
  status: z.string(),
  from_address: z.string(),
  from_latitude: decimal.nullable().optional(),
  from_longitude: decimal.nullable().optional(),
  to_address: z.string(),
  to_latitude: decimal.nullable().optional(),
  to_longitude: decimal.nullable().optional(),
  cargo_photo: url,
  declared_value: decimal,
  recipient_name: z.string(),
  recipient_phone: z.string(),
  deadline: dateTime.optional(),
  pickup_photo: url.nullable().optional(),
  handover_photo: url.nullable().optional(),
  picked_up_at: dateTime.nullable().optional(),
  delivered_at: dateTime.nullable().optional(),
});

export type Task = z.infer<typeof taskSchema>;
export type TaskType = z.infer<typeof taskTypeSchema>;
export type TaskStatus = z.infer<typeof taskStatusSchema>;
export type TaskUser = z.infer<typeof taskUserSchema>;
export type TaskResponse = z.infer<typeof responseSchema>;
export type Offer = z.infer<typeof offerSchema>;
export type PublicExecutor = z.infer<typeof publicExecutorSchema>;
export type Review = z.infer<typeof reviewSchema>;
export type Conversation = z.infer<typeof conversationSchema>;
export type Message = z.infer<typeof messageSchema>;
export type Notification = z.infer<typeof notificationSchema>;
export type Vacancy = z.infer<typeof vacancySchema>;
export type Application = z.infer<typeof applicationSchema>;
export type Delivery = z.infer<typeof deliverySchema>;

/** "150.00" → 150. Decimal text from the API is only ever used for display. */
export const toAmount = (value: string | null | undefined): number | null =>
  value == null || value === "" ? null : Number(value);

/** The `cursor` parameter of a page's `next` URL, so the browser never needs the backend host. */
export function nextCursor(next: string | null | undefined): string | undefined {
  if (!next) return undefined;
  try {
    return new URL(next).searchParams.get("cursor") ?? undefined;
  } catch {
    return undefined;
  }
}
