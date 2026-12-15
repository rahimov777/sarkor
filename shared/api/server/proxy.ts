import "server-only";
import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { FE_ERROR, type ErrorFields } from "../error";
import {
  applicationPageSchema,
  applicationSchema,
  complaintSchema,
  conversationSchema,
  deliverySchema,
  messagePageSchema,
  messageSchema,
  notificationPageSchema,
  publicExecutorSchema,
  offerListSchema,
  responseSchema,
  reviewPageSchema,
  reviewSchema,
  taskPageSchema,
  taskPhotoSchema,
  taskSchema,
  vacancyPageSchema,
  vacancySchema,
  vacancyTemplatesSchema,
} from "../marketplace";
import { callBackend, type BackendResult } from "./backend";
import { checkOrigin, fail, failFrom, languageOf } from "./respond";
import { withSession } from "./session";
import { scrubTask, scrubTaskPage } from "./taskPrivacy";

/**
 * One BFF entry for the marketplace endpoints. Only the routes listed here reach the backend,
 * each with its own query parameters and request body taken from the OpenAPI contract: anything
 * else is refused before it leaves this server. Every successful response is parsed with its
 * resource schema (shared/api/marketplace.ts) before it is passed on: fields outside the contract
 * are dropped, and a response that doesn't match is refused with 502 fe_invalid_response.
 */

type Method = "GET" | "POST" | "PATCH" | "DELETE";

type Multipart = {
  /** Text parts, checked like a JSON body. */
  fields: z.ZodObject;
  /** File parts: name → required. Every file here is a photo. */
  files: Record<string, boolean>;
};

type Rule = {
  method: Method;
  /** Backend path without /api/v1, ids as \d+. */
  path: RegExp;
  query?: readonly string[];
  /** JSON body (strict: unknown keys are refused). Absent = no body. */
  body?: z.ZodType;
  multipart?: Multipart;
  /** Schema of a successful response; "empty" = 204 No Content. */
  response: z.ZodType | "empty";
  /** No session needed (the backend allows anonymous access). */
  anonymous?: boolean;
  /** The response holds tasks: address and coordinates reach only their participants. */
  tasks?: "one" | "page";
};

const id = "(\\d{1,12})";
const route = (s: string) => new RegExp(`^${s.replaceAll(":id", id)}$`);

/** The contract's decimal pattern, unchanged (OpenAPI: budget, price, salary, declared_value). */
export const DECIMAL_PATTERN = /^-?\d{0,8}(?:\.\d{0,2})?$/;
/** The contract's delivery code pattern (CodeWithPhotoRequest). */
export const CODE_PATTERN = /^\d{4}$/;
const decimal = z.string().regex(DECIMAL_PATTERN);
const dateTime = z.iso.datetime({ offset: true });
const positive = z.int().positive();
const PAGE = ["cursor", "page_size"] as const;

const taskWrite = z.strictObject({
  category: positive,
  description: z.string().trim().min(1).max(2000),
  district: positive,
  address: z.string().trim().max(255).optional(),
  timing: z.enum(["urgent", "today", "scheduled"]).optional(),
  scheduled_at: dateTime.nullable().optional(),
  budget: decimal.nullable().optional(),
});

type TaskWrite = Partial<z.infer<typeof taskWrite>>;

/**
 * Confirmed by the backend team: "scheduled" needs scheduled_at (in the future; the wizard checks
 * that, so this server never depends on its own clock). Without timing the backend uses "today".
 */
const scheduledNeedsTime = (task: TaskWrite, ctx: z.RefinementCtx) => {
  if (task.timing === "scheduled" && !task.scheduled_at) {
    ctx.addIssue({ code: "custom", path: ["scheduled_at"], message: "required" });
  }
};
/** On creation a time without "scheduled" timing would be ignored or refused: never sent. */
const taskCreate = taskWrite.superRefine((task, ctx) => {
  scheduledNeedsTime(task, ctx);
  if (task.scheduled_at && task.timing !== "scheduled") {
    ctx.addIssue({ code: "custom", path: ["scheduled_at"], message: "only with scheduled timing" });
  }
});

const vacancyWrite = z.strictObject({
  template: positive.nullable().optional(),
  title: z.string().trim().max(150).optional(),
  salary: decimal.nullable().optional(),
  district_id: positive,
  schedule: z.enum(["full_day", "shift", "part_time"]),
  description: z.string().trim().max(3000).optional(),
  requirements: z.string().trim().max(2000).optional(),
});

const RULES: readonly Rule[] = [
  // Tasks
  { method: "GET", path: route("/tasks"), query: ["category", "district", "type", ...PAGE], response: taskPageSchema, tasks: "page" },
  { method: "POST", path: route("/tasks"), body: taskCreate, response: taskSchema, tasks: "one" },
  { method: "GET", path: route("/tasks/my"), query: PAGE, response: taskPageSchema, tasks: "page" },
  { method: "GET", path: route("/tasks/assigned"), query: PAGE, response: taskPageSchema, tasks: "page" },
  { method: "GET", path: route("/tasks/:id"), response: taskSchema, tasks: "one" },
  { method: "PATCH", path: route("/tasks/:id"), body: taskWrite.partial().superRefine(scheduledNeedsTime), response: taskSchema, tasks: "one" },
  { method: "POST", path: route("/tasks/:id/(start|complete|cancel|no-show)"), response: taskSchema, tasks: "one" },
  {
    method: "POST",
    path: route("/tasks/:id/photos"),
    response: taskPhotoSchema,
    multipart: { fields: z.strictObject({}), files: { image: true } },
  },
  { method: "DELETE", path: route("/tasks/:id/photos/:id"), response: "empty" },
  // Offers ("responses") and selection
  { method: "GET", path: route("/tasks/:id/responses"), query: ["verified_only"], response: offerListSchema },
  {
    method: "POST",
    path: route("/tasks/:id/responses"),
    response: responseSchema,
    body: z.strictObject({ price: decimal, comment: z.string().trim().max(500).optional() }),
  },
  { method: "DELETE", path: route("/tasks/:id/responses/:id"), response: "empty" },
  { method: "POST", path: route("/tasks/:id/select"), body: z.strictObject({ response: positive }), response: taskSchema, tasks: "one" },
  {
    method: "POST",
    path: route("/tasks/:id/reviews"),
    response: reviewSchema,
    body: z.strictObject({
      rating: z.int().min(1).max(5),
      text: z.string().trim().max(1000).optional(),
    }),
  },
  // Profiles and reviews
  { method: "GET", path: route("/executors/:id"), response: publicExecutorSchema },
  { method: "GET", path: route("/executors/:id/reviews"), query: PAGE, response: reviewPageSchema },
  // Chat
  { method: "GET", path: route("/conversations"), response: z.array(conversationSchema) },
  {
    method: "POST",
    path: route("/conversations"),
    response: conversationSchema,
    // Exactly one of the two (confirmed): a task offer or a vacancy application.
    body: z.union([
      z.strictObject({ response: positive }),
      z.strictObject({ application: positive }),
    ]),
  },
  { method: "GET", path: route("/conversations/:id/messages"), query: [...PAGE, "after"], response: messagePageSchema },
  {
    method: "POST",
    path: route("/conversations/:id/messages"),
    response: messageSchema,
    body: z.strictObject({ text: z.string().trim().min(1).max(2000) }),
    multipart: {
      fields: z.strictObject({ text: z.string().trim().max(2000).optional() }),
      files: { photo: true },
    },
  },
  { method: "POST", path: route("/conversations/:id/read"), response: "empty" },
  // Delivery
  {
    method: "POST",
    path: route("/deliveries"),
    response: deliverySchema,
    multipart: {
      fields: z.strictObject({
        description: z.string().trim().min(1).max(2000),
        from_district: z.string().regex(/^\d{1,12}$/),
        from_address: z.string().trim().min(1).max(255),
        to_address: z.string().trim().min(1).max(255),
        declared_value: decimal,
        recipient_name: z.string().trim().min(1).max(100),
        recipient_phone: z.string().regex(/^\+992\d{9}$/),
        deadline: dateTime.optional(),
        budget: decimal.optional(),
      }),
      files: { cargo_photo: true },
    },
  },
  { method: "GET", path: route("/deliveries/:id"), response: deliverySchema },
  {
    method: "POST",
    path: route("/deliveries/:id/(pickup|handover)"),
    response: deliverySchema,
    multipart: {
      fields: z.strictObject({ code: z.string().regex(CODE_PATTERN) }),
      files: { photo: true },
    },
  },
  // GET /track/{token} is left out: its response has no schema in the contract.
  // Notifications
  { method: "GET", path: route("/notifications"), query: PAGE, response: notificationPageSchema },
  {
    method: "POST",
    path: route("/notifications/read"),
    response: "empty",
    body: z.strictObject({ ids: z.array(positive).max(500).optional() }),
  },
  // Complaints
  { method: "GET", path: route("/complaints"), response: z.array(complaintSchema) },
  {
    method: "POST",
    path: route("/complaints"),
    response: complaintSchema,
    body: z.strictObject({
      target_user: positive.nullable().optional(),
      task: positive.nullable().optional(),
      vacancy: positive.nullable().optional(),
      reason: z.enum(["fraud", "no_show", "bad_work", "rude", "fake", "prohibited", "other"]),
      text: z.string().trim().max(1000).optional(),
    }),
  },
  // Vacancies
  {
    method: "GET",
    path: route("/vacancies"),
    response: vacancyPageSchema,
    query: ["district", "schedule", "template", ...PAGE],
  },
  { method: "POST", path: route("/vacancies"), body: vacancyWrite, response: vacancySchema },
  {
    // The live schema documents a single Vacancy here (no list, no paging parameters), while a
    // "my vacancies" list is expected: any of the three shapes passes, and the screen reads a list.
    method: "GET",
    path: route("/vacancies/my"),
    response: z.union([vacancyPageSchema, z.array(vacancySchema), vacancySchema]),
  },
  { method: "GET", path: route("/vacancies/applications/my"), query: PAGE, response: applicationPageSchema },
  { method: "GET", path: route("/vacancies/:id"), response: vacancySchema },
  { method: "PATCH", path: route("/vacancies/:id"), body: vacancyWrite.partial(), response: vacancySchema },
  { method: "POST", path: route("/vacancies/:id/(close|extend)"), response: vacancySchema },
  { method: "GET", path: route("/vacancies/:id/applications"), query: PAGE, response: applicationPageSchema },
  {
    method: "PATCH",
    path: route("/vacancies/:id/applications/:id"),
    response: applicationSchema,
    body: z.strictObject({ status: z.enum(["invited", "rejected"]) }),
  },
  {
    method: "POST",
    path: route("/vacancies/:id/apply"),
    response: applicationSchema,
    body: z.strictObject({ cover_text: z.string().trim().max(1000).optional() }),
  },
  { method: "GET", path: route("/vacancy-templates"), anonymous: true, response: vacancyTemplatesSchema },
];

/** Uploads pass through this server in memory: a hard cap for the whole request. */
const MAX_UPLOAD_BYTES = 25 * 1024 * 1024;

function validationError(issues: readonly { path: readonly PropertyKey[] }[]) {
  const fields: ErrorFields = {};
  for (const issue of issues) {
    if (issue.path.length) fields[String(issue.path[0])] = ["invalid"];
  }
  return fail(400, "validation_error", fields);
}

/** The body to forward, or the error response. */
async function readRequestBody(
  request: NextRequest,
  rule: Rule,
): Promise<{ body?: unknown } | NextResponse> {
  if (!rule.body && !rule.multipart) return {};
  const type = request.headers.get("content-type") ?? "";

  if (rule.multipart && type.startsWith("multipart/form-data")) {
    const length = Number(request.headers.get("content-length") ?? NaN);
    if (!Number.isFinite(length) || length > MAX_UPLOAD_BYTES) {
      return fail(413, "payload_too_large");
    }
    const form = await request.formData().catch(() => null);
    if (!form) return fail(400, "validation_error");
    const text: Record<string, string> = {};
    const out = new FormData();
    for (const [name, value] of form.entries()) {
      if (typeof value === "string") {
        if (name in text) return validationError([{ path: [name] }]);
        text[name] = value;
      } else if (!(name in rule.multipart.files) || !value.type.startsWith("image/")) {
        return validationError([{ path: [name] }]);
      }
    }
    const parsed = rule.multipart.fields.safeParse(text);
    if (!parsed.success) return validationError(parsed.error.issues);
    for (const [name, value] of Object.entries(parsed.data)) {
      if (value !== undefined) out.append(name, String(value));
    }
    for (const [name, required] of Object.entries(rule.multipart.files)) {
      const files = form.getAll(name).filter((v): v is File => typeof v !== "string");
      if (files.length > 1 || (required && files.length === 0)) {
        return validationError([{ path: [name] }]);
      }
      if (files[0]) out.append(name, files[0], files[0].name || name);
    }
    return { body: out };
  }

  if (!rule.body) return fail(415, FE_ERROR.unknown);
  if (!type.startsWith("application/json")) return fail(415, FE_ERROR.unknown);
  const parsed = rule.body.safeParse(await request.json().catch(() => null));
  return parsed.success ? { body: parsed.data } : validationError(parsed.error.issues);
}

/**
 * The signed-in user's id, from the backend's own GET /me (never from the browser). A token always
 * belongs to the same user, so the answer is kept for a few minutes per token.
 */
const VIEWER_TTL_MS = 5 * 60_000;
const VIEWER_CACHE_MAX = 1000;
const viewers = new Map<string, { id: number; until: number }>();
const viewerSchema = z.object({ id: z.int() });

async function viewerIdOf(access: string, acceptLanguage: string): Promise<number | null> {
  const cached = viewers.get(access);
  if (cached && cached.until > Date.now()) return cached.id;
  const result = await callBackend("/me", { method: "GET", access, acceptLanguage });
  const parsed = result.status === 200 ? viewerSchema.safeParse(result.body) : null;
  if (!parsed?.success) return null;
  viewers.delete(access);
  if (viewers.size >= VIEWER_CACHE_MAX) viewers.delete(viewers.keys().next().value!);
  viewers.set(access, { id: parsed.data.id, until: Date.now() + VIEWER_TTL_MS });
  return parsed.data.id;
}

/**
 * Errors pass through (code and fields only); successes only in the contract's shape. Responses
 * holding tasks also lose the private fields for non-participants; if the viewer can't be
 * identified, nothing is passed on (502) rather than guessing either way.
 */
export function respondFor(rule: Pick<Rule, "response" | "tasks">, acceptLanguage = "tg") {
  return async (result: BackendResult, access?: string): Promise<NextResponse> => {
    if (result.status < 200 || result.status > 299) return failFrom(result);
    if (rule.response === "empty") {
      return result.status === 204 || result.body === null
        ? new NextResponse(null, { status: 204, headers: { "Cache-Control": "no-store" } })
        : fail(502, FE_ERROR.invalidResponse);
    }
    const parsed = rule.response.safeParse(result.body);
    if (!parsed.success) return fail(502, FE_ERROR.invalidResponse);
    let data: unknown = parsed.data;
    if (rule.tasks) {
      const viewer = access ? await viewerIdOf(access, acceptLanguage) : null;
      if (viewer === null) return fail(502, FE_ERROR.unknown);
      data =
        rule.tasks === "page"
          ? scrubTaskPage(data as z.infer<typeof taskPageSchema>, viewer)
          : scrubTask(data as z.infer<typeof taskSchema>, viewer);
    }
    // The backend's own success status is kept (201 Created stays 201).
    return NextResponse.json(data, { status: result.status, headers: { "Cache-Control": "no-store" } });
  };
}

export async function proxy(request: NextRequest, segments: string[]): Promise<NextResponse> {
  const method = request.method as Method;
  const path = `/${segments.map(encodeURIComponent).join("/")}`;
  const rule = RULES.find((r) => r.method === method && r.path.test(path));
  if (!rule) {
    const known = RULES.some((r) => r.path.test(path));
    return fail(known ? 405 : 404, known ? "method_not_allowed" : "not_found");
  }

  if (method !== "GET") {
    const denied = checkOrigin(request);
    if (denied) return denied;
  }

  const query = new URLSearchParams();
  for (const name of rule.query ?? []) {
    const value = request.nextUrl.searchParams.get(name);
    if (value !== null && value.length <= 500) query.set(name, value);
  }
  const target = query.size ? `${path}?${query}` : path;

  const read = await readRequestBody(request, rule);
  if (read instanceof NextResponse) return read;

  if (rule.anonymous) {
    return respondFor(rule, languageOf(request))(
      await callBackend(target, { method, body: read.body, acceptLanguage: languageOf(request) }),
    );
  }
  return withSession(request, target, { method, body: read.body }, respondFor(rule, languageOf(request)));
}
