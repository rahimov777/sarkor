import "server-only";
import type { NextRequest, NextResponse } from "next/server";
import { ACCESS_COOKIE, SESSION_COOKIE } from "@/shared/lib/session";
import { FE_ERROR } from "../error";
import { tokenRefreshSchema, type Tokens } from "../schemas";
import { callBackend, type BackendResult } from "./backend";
import { fail, languageOf } from "./respond";

/**
 * Cookie lifetime = the token's own `exp`. It is only read here; the backend verifies the token.
 * Token lifetimes aren't documented, so without `exp` the cookie lasts for the browser session.
 */
function maxAgeOf(token: string): number | undefined {
  try {
    const payload = JSON.parse(Buffer.from(token.split(".")[1], "base64url").toString("utf8"));
    if (typeof payload?.exp !== "number") return undefined;
    return Math.max(1, Math.floor(payload.exp - Date.now() / 1000));
  } catch {
    return undefined;
  }
}

/** COOKIE_SECURE=false is only for trying a production build over plain http on the LAN. */
const cookieOptions = () => ({
  httpOnly: true,
  sameSite: "lax" as const,
  path: "/",
  secure: process.env.NODE_ENV === "production" && process.env.COOKIE_SECURE !== "false",
});

export function setSession(response: NextResponse, { access, refresh }: Tokens) {
  const options = cookieOptions();
  response.cookies.set(ACCESS_COOKIE, access, { ...options, maxAge: maxAgeOf(access) });
  response.cookies.set(SESSION_COOKIE, refresh, { ...options, maxAge: maxAgeOf(refresh) });
}

export function clearSession(response: NextResponse) {
  for (const name of [ACCESS_COOKIE, SESSION_COOKIE]) {
    response.cookies.set(name, "", { ...cookieOptions(), maxAge: 0 });
  }
}

type Refreshed =
  | { kind: "ok"; tokens: Tokens }
  /** The backend refused the refresh token: the session is over. */
  | { kind: "rejected" }
  /** Anything else (network, 5xx, 429…): keep the session, the user can retry. */
  | { kind: "failed"; result: BackendResult };

/**
 * Parallel requests with the same expired access token share one refresh: if the backend rotates
 * refresh tokens, a second call with the old one would fail. The result stays for a few seconds
 * for requests that were sent before the browser stored the new cookies.
 * Per server process: several instances need sticky sessions or a shared store.
 */
const GRACE_MS = 10_000;
/** On globalThis: Next bundles each route separately, and they must share one map. */
const shared = globalThis as typeof globalThis & {
  sarkorRefreshes?: Map<string, Promise<Refreshed>>;
};
const refreshes = (shared.sarkorRefreshes ??= new Map());

function refreshTokens(refresh: string, acceptLanguage: string): Promise<Refreshed> {
  const running = refreshes.get(refresh);
  if (running) return running;

  const task = (async (): Promise<Refreshed> => {
    const result = await callBackend("/auth/refresh", {
      method: "POST",
      body: { refresh },
      acceptLanguage,
    });
    if (result.status === 401) return { kind: "rejected" };
    const parsed = tokenRefreshSchema.safeParse(result.body);
    if (result.status === 200 && parsed.success) return { kind: "ok", tokens: parsed.data };
    return { kind: "failed", result };
  })();

  refreshes.set(refresh, task);
  void task.then((outcome) => {
    if (outcome.kind === "ok") setTimeout(() => refreshes.delete(refresh), GRACE_MS);
    else refreshes.delete(refresh);
  });
  return task;
}

/** If this token was just exchanged, the new one, so logout revokes the right token. */
export async function latestRefreshToken(refresh: string): Promise<string> {
  const outcome = await refreshes.get(refresh);
  return outcome?.kind === "ok" ? outcome.tokens.refresh : refresh;
}

function signedOut(): NextResponse {
  const response = fail(401, "not_authenticated");
  clearSession(response);
  return response;
}

/**
 * Calls the backend as the signed-in user: on a 401 it refreshes once and retries once (plan §9.6).
 * `respond` builds the browser's response from the result and the access token that got it;
 * new cookies are added to it.
 */
export async function withSession(
  request: NextRequest,
  path: string,
  init: { method: "GET" | "POST" | "PATCH" | "DELETE"; body?: unknown },
  respond: (result: BackendResult, access: string) => NextResponse | Promise<NextResponse>,
): Promise<NextResponse> {
  const acceptLanguage = languageOf(request);
  const access = request.cookies.get(ACCESS_COOKIE)?.value;
  const refresh = request.cookies.get(SESSION_COOKIE)?.value;
  const call = (token: string) => callBackend(path, { ...init, access: token, acceptLanguage });

  if (access) {
    const result = await call(access);
    if (result.status !== 401) return respond(result, access);
  }
  if (!refresh) return signedOut();

  const outcome = await refreshTokens(refresh, acceptLanguage);
  if (outcome.kind === "rejected") return signedOut();
  if (outcome.kind === "failed") {
    // A refresh problem must not look like a problem with the user's own input.
    const { status, retryAfter } = outcome.result;
    return fail(status === 429 ? 429 : 502, FE_ERROR.unknown, {}, retryAfter);
  }

  const result = await call(outcome.tokens.access);
  if (result.status === 401) return signedOut();
  const response = await respond(result, outcome.tokens.access);
  setSession(response, outcome.tokens);
  return response;
}
