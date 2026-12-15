import "server-only";
import { NextResponse, type NextRequest } from "next/server";
import type { z } from "zod";
import { routing } from "@/i18n/routing";
import { FE_ERROR, parseErrorBody, type ErrorFields } from "../error";
import type { BackendResult } from "./backend";

const NO_STORE = { "Cache-Control": "no-store" };

export const ok = (body: unknown) => NextResponse.json(body, { headers: NO_STORE });

export function fail(
  status: number,
  code: string,
  fields: ErrorFields = {},
  retryAfter: string | null = null,
) {
  return NextResponse.json(
    { code, fields },
    { status, headers: { ...NO_STORE, ...(retryAfter ? { "Retry-After": retryAfter } : {}) } },
  );
}

/** Passes a backend error on without its message: the UI has its own translated texts. */
export function failFrom(result: BackendResult) {
  const { code, fields } = parseErrorBody(result.body);
  const status = result.status >= 400 && result.status <= 599 ? result.status : 502;
  return fail(status, code, fields, result.retryAfter);
}

export function languageOf(request: NextRequest): string {
  const wanted = request.headers.get("accept-language")?.slice(0, 2);
  return routing.locales.find((l) => l === wanted) ?? routing.defaultLocale;
}

/**
 * CSRF guard for everything that changes state: browsers always send Origin on these requests,
 * and it must be this site. It works together with SameSite=Lax cookies and JSON-only bodies.
 */
function sameOrigin(request: NextRequest): boolean {
  const origin = request.headers.get("origin");
  if (!origin) return false;
  const hosts = [request.headers.get("x-forwarded-host"), request.headers.get("host")];
  try {
    return hosts.includes(new URL(origin).host);
  } catch {
    return false;
  }
}

export function checkOrigin(request: NextRequest): NextResponse | null {
  return sameOrigin(request) ? null : fail(403, FE_ERROR.forbiddenOrigin);
}

type Body<T> = { ok: true; data: T } | { ok: false; response: NextResponse };

/** Same origin, JSON, and a valid body. */
export async function readBody<T extends z.ZodType>(
  request: NextRequest,
  schema: T,
): Promise<Body<z.infer<T>>> {
  const denied = checkOrigin(request);
  if (denied) return { ok: false, response: denied };
  if (!request.headers.get("content-type")?.startsWith("application/json")) {
    return { ok: false, response: fail(415, FE_ERROR.unknown) };
  }
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (parsed.success) return { ok: true, data: parsed.data };
  const fields: ErrorFields = {};
  for (const issue of parsed.error.issues) {
    if (issue.path.length) fields[String(issue.path[0])] = ["invalid"];
  }
  return { ok: false, response: fail(400, "validation_error", fields) };
}
