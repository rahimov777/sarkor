/**
 * Rules of the create-task wizard, kept free of React so they can be tested on their own.
 * From the backend team (confirmed): `type` is never sent; timing "urgent" makes an urgent task,
 * any other timing a one-off task; "scheduled" needs a future scheduled_at; without timing the
 * backend uses "today", so the wizard always sends it explicitly.
 */

export type Timing = "urgent" | "today" | "scheduled";

export type TaskDraft = {
  timing: Timing;
  category: number | null;
  description: string;
  district: number | null;
  address: string;
  /** Digits only: "ddmmyyyy" and "hhmm" (the masked fields keep the separators out). */
  date: string;
  time: string;
  budgetMode: "offers" | "fixed";
  /** Whole somoni. */
  amount: number | null;
};

export const DESCRIPTION_MAX = 2000;
export const ADDRESS_MAX = 255;
/** PriceField takes 7 digits; the contract's decimal allows 8 before the point. */
export const AMOUNT_MAX = 9_999_999;

export const emptyDraft = (timing: Timing = "urgent"): TaskDraft => ({
  timing,
  category: null,
  description: "",
  district: null,
  address: "",
  date: "",
  time: "",
  budgetMode: "offers",
  amount: null,
});

/** The calendar date and time in the user's own time zone, or null if they don't exist. */
export function parseScheduled(date: string, time: string): Date | null {
  if (!/^\d{8}$/.test(date) || !/^\d{4}$/.test(time)) return null;
  const day = Number(date.slice(0, 2));
  const month = Number(date.slice(2, 4));
  const year = Number(date.slice(4));
  const hours = Number(time.slice(0, 2));
  const minutes = Number(time.slice(2));
  if (hours > 23 || minutes > 59) return null;
  const at = new Date(year, month - 1, day, hours, minutes);
  // new Date rolls 31.02 over into March: a different day back means the date doesn't exist.
  if (at.getFullYear() !== year || at.getMonth() !== month - 1 || at.getDate() !== day) return null;
  return at;
}

export type DetailsField = "description" | "district" | "address" | "date" | "time" | "amount";
export type DetailsError = "required" | "invalid" | "past" | "tooLong";

/** Step 3. `now` is passed in so the future-time rule is testable. */
export function validateDetails(
  draft: TaskDraft,
  now: Date = new Date(),
): Partial<Record<DetailsField, DetailsError>> {
  const errors: Partial<Record<DetailsField, DetailsError>> = {};
  const description = draft.description.trim();
  if (!description) errors.description = "required";
  else if (description.length > DESCRIPTION_MAX) errors.description = "tooLong";
  if (draft.district === null) errors.district = "required";
  if (draft.address.trim().length > ADDRESS_MAX) errors.address = "tooLong";

  if (draft.timing === "scheduled") {
    const dateOk = /^\d{8}$/.test(draft.date);
    const timeOk = /^\d{4}$/.test(draft.time);
    if (!draft.date) errors.date = "required";
    else if (!dateOk) errors.date = "invalid";
    if (!draft.time) errors.time = "required";
    else if (!timeOk) errors.time = "invalid";
    if (dateOk && timeOk) {
      const at = parseScheduled(draft.date, draft.time);
      if (!at) {
        // Which part is wrong: an hour above 23 is the time, anything else the date.
        if (Number(draft.time.slice(0, 2)) > 23 || Number(draft.time.slice(2)) > 59) {
          errors.time = "invalid";
        } else errors.date = "invalid";
      } else if (at.getTime() <= now.getTime()) errors.time = "past";
    }
  }

  if (draft.budgetMode === "fixed") {
    if (draft.amount === null || draft.amount <= 0) errors.amount = "required";
    else if (!Number.isInteger(draft.amount) || draft.amount > AMOUNT_MAX) errors.amount = "invalid";
  }
  return errors;
}

export type NewTaskRequest = {
  category: number;
  description: string;
  district: number;
  address?: string;
  timing: Timing;
  scheduled_at?: string;
  budget?: string;
};

/**
 * The POST /tasks body. Call only after validateDetails found nothing and a category is chosen.
 * No `type`, no scheduled_at unless the timing is "scheduled", no budget when providers propose.
 */
export function toRequest(draft: TaskDraft): NewTaskRequest {
  if (draft.category === null || draft.district === null) {
    throw new Error("toRequest: incomplete draft");
  }
  const body: NewTaskRequest = {
    category: draft.category,
    description: draft.description.trim(),
    district: draft.district,
    timing: draft.timing,
  };
  const address = draft.address.trim();
  if (address) body.address = address;
  if (draft.timing === "scheduled") {
    const at = parseScheduled(draft.date, draft.time);
    if (!at) throw new Error("toRequest: invalid scheduled time");
    body.scheduled_at = at.toISOString();
  }
  if (draft.budgetMode === "fixed" && draft.amount !== null) body.budget = String(draft.amount);
  return body;
}

/** The card type the review step shows: the backend derives it from the timing. */
export const typeOfTiming = (timing: Timing) => (timing === "urgent" ? "urgent" : "one_time");

export type ServerErrors = Partial<Record<DetailsField | "category", string>>;

/** The backend's field errors a draft change answers: each one is dropped once its field changes. */
const ANSWERS: Record<keyof TaskDraft, (DetailsField | "category")[]> = {
  timing: ["time", "date"],
  category: ["category"],
  description: ["description"],
  district: ["district"],
  address: ["address"],
  date: ["date", "time"],
  time: ["time"],
  // Switching to "providers propose" removes the budget altogether, so its error goes too.
  budgetMode: ["amount"],
  amount: ["amount"],
};

export function clearAnswered(errors: ServerErrors, patch: Partial<TaskDraft>): ServerErrors {
  const next = { ...errors };
  for (const key of Object.keys(patch) as (keyof TaskDraft)[]) {
    for (const field of ANSWERS[key] ?? []) delete next[field];
  }
  return next;
}

/** Only errors about a field the draft still sends can hold the step (no hidden blockers). */
export function blockingServerErrors(errors: ServerErrors, draft: TaskDraft): ServerErrors {
  const next = { ...errors };
  if (draft.budgetMode !== "fixed") delete next.amount;
  for (const key of Object.keys(next) as (keyof ServerErrors)[]) if (!next[key]) delete next[key];
  return next;
}

/** The BFF refuses uploads above 25 MB (proxy.ts MAX_UPLOAD_BYTES); checked before sending. */
export const MAX_PHOTO_BYTES = 25 * 1024 * 1024;

export type PhotoProblem = "notImage" | "tooBig";

export function photoProblem(file: { type: string; size: number }): PhotoProblem | null {
  if (!file.type.startsWith("image/")) return "notImage";
  if (file.size > MAX_PHOTO_BYTES) return "tooBig";
  return null;
}

/**
 * What a failed POST /tasks means. There is no idempotency key (confirmed), so only a 4xx answer
 * proves nothing was created. A 5xx, a gateway error or a lost connection may come after the
 * backend saved the task: the outcome is unknown, and the wizard must not POST again by itself.
 */
export function creationFailure(status: number | null): "refused" | "unknown" {
  return status !== null && status >= 400 && status < 500 ? "refused" : "unknown";
}
