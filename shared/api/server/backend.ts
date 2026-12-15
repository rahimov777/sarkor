import "server-only";
import { FE_ERROR } from "../error";

const TIMEOUT_MS = 15_000;

export type BackendResult = {
  status: number;
  body: unknown;
  retryAfter: string | null;
};

type Options = {
  method: "GET" | "POST" | "PATCH" | "DELETE";
  /** JSON, or FormData for file uploads (sent as multipart, with its own boundary). */
  body?: unknown;
  access?: string;
  acceptLanguage: string;
};

/** Every path in the live OpenAPI schema starts with this. */
export const API_PATH_PREFIX = "/api/v1";

/**
 * The live schema (https://medhub.softclub.tj/api/schema/, OpenAPI 3.0.3) declares no `servers`,
 * so by the OpenAPI rules its server is "/" on the schema's own host, and every documented path
 * starts with "/api/v1". The URL is that documented path resolved against the server's origin.
 * API_BASE_URL (read at run time) wins over NEXT_PUBLIC_API_BASE_URL (fixed at build time); only
 * its origin is used, so a value with or without a trailing path gives the same URL.
 */
export function documentedUrl(base: string, path: string): string {
  return new URL(`${API_PATH_PREFIX}${path}`, new URL(base).origin).toString();
}

const failure = (status: number, code: string): BackendResult => ({
  status,
  body: { code, fields: {} },
  retryAfter: null,
});

/**
 * One call to the real backend. Never throws: network problems become 502/504 results.
 * `path` is a documented path without its "/api/v1" prefix, e.g. "/tasks/12" (see documentedUrl).
 */
export async function callBackend(
  path: string,
  { method, body, access, acceptLanguage }: Options,
): Promise<BackendResult> {
  const base = process.env.API_BASE_URL || process.env.NEXT_PUBLIC_API_BASE_URL;
  if (!base) return failure(500, FE_ERROR.config);
  try {
    const response = await fetch(documentedUrl(base, path), {
      method,
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.timeout(TIMEOUT_MS),
      headers: {
        Accept: "application/json",
        "Accept-Language": acceptLanguage,
        ...(access ? { Authorization: `Bearer ${access}` } : {}),
        ...(body === undefined || body instanceof FormData
          ? {}
          : { "Content-Type": "application/json" }),
      },
      body:
        body === undefined ? undefined : body instanceof FormData ? body : JSON.stringify(body),
    });
    const text = await response.text();
    let data: unknown = null;
    try {
      data = text ? JSON.parse(text) : null;
    } catch {
      // Not JSON (e.g. an HTML error page): parseErrorBody turns it into fe_unknown.
    }
    return { status: response.status, body: data, retryAfter: response.headers.get("Retry-After") };
  } catch (error) {
    const timedOut = error instanceof Error && error.name === "TimeoutError";
    return timedOut ? failure(504, FE_ERROR.timeout) : failure(502, FE_ERROR.network);
  }
}
