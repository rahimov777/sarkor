/**
 * The backend's error shape is {code, message, fields}. Its codes are not documented, so the UI
 * decides by HTTP status and by which field failed, never by guessed codes.
 * Codes starting with `fe_` are made by this frontend and never come from the backend.
 */
export const FE_ERROR = {
  network: "fe_network",
  timeout: "fe_timeout",
  invalidResponse: "fe_invalid_response",
  unknown: "fe_unknown",
  config: "fe_config",
  forbiddenOrigin: "fe_forbidden_origin",
} as const;

export type ErrorFields = Record<string, string[]>;

export class ApiError extends Error {
  constructor(
    public readonly code: string,
    public readonly status = 500,
    public readonly fields: ErrorFields = {},
    /** From the Retry-After header, when the backend sends it. */
    public readonly retryAfterSec?: number,
  ) {
    super(code);
    this.name = "ApiError";
  }
}

/** Retry-After in seconds. Its HTTP-date form is supported too. */
export function parseRetryAfter(value: string | null): number | undefined {
  if (!value) return undefined;
  const seconds = /^\d+$/.test(value.trim())
    ? Number(value)
    : Math.ceil((Date.parse(value) - Date.now()) / 1000);
  return Number.isFinite(seconds) && seconds > 0 ? seconds : undefined;
}

/** Reads {code, message, fields} out of anything, including a body that isn't JSON. */
export function parseErrorBody(body: unknown): { code: string; fields: ErrorFields } {
  const source = typeof body === "object" && body !== null ? (body as Record<string, unknown>) : {};
  const fields: ErrorFields = {};
  if (typeof source.fields === "object" && source.fields !== null) {
    for (const [name, value] of Object.entries(source.fields)) {
      const list = Array.isArray(value) ? value : [value];
      fields[name] = list.filter((v): v is string => typeof v === "string");
    }
  }
  return { code: typeof source.code === "string" ? source.code : FE_ERROR.unknown, fields };
}
