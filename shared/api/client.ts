import type { z } from "zod";
import { ApiError, FE_ERROR, parseErrorBody, parseRetryAfter } from "./error";

type Options = {
  method?: "GET" | "POST" | "PATCH" | "DELETE";
  /** JSON, or FormData for file uploads. */
  body?: unknown;
  signal?: AbortSignal;
};

/**
 * Browser HTTP client. It only talks to this site's /api routes, which hold the tokens
 * in httpOnly cookies and call the backend. Components never call it: a feature's api.ts does.
 */
export async function apiRequest<T extends z.ZodType>(
  path: `/api/${string}`,
  schema: T,
  { method = "GET", body, signal }: Options = {},
): Promise<z.infer<T>> {
  let response: Response;
  try {
    response = await fetch(path, {
      method,
      signal,
      cache: "no-store",
      headers: {
        Accept: "application/json",
        "Accept-Language": document.documentElement.lang,
        ...(body === undefined || body instanceof FormData
          ? {}
          : { "Content-Type": "application/json" }),
      },
      body:
        body === undefined ? undefined : body instanceof FormData ? body : JSON.stringify(body),
    });
  } catch (cause) {
    if (signal?.aborted) throw cause;
    throw new ApiError(FE_ERROR.network, 0);
  }

  const data: unknown = await response.json().catch(() => null);
  if (!response.ok) {
    const { code, fields } = parseErrorBody(data);
    const retryAfter = parseRetryAfter(response.headers.get("Retry-After"));
    throw new ApiError(code, response.status, fields, retryAfter);
  }
  const parsed = schema.safeParse(data);
  if (!parsed.success) throw new ApiError(FE_ERROR.invalidResponse, 502);
  return parsed.data;
}
