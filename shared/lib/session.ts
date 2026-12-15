/**
 * Session cookies (plan §9.6). Both are httpOnly and written only by the /api routes
 * (shared/api/server/session.ts). proxy.ts only checks whether SESSION_COOKIE exists.
 *
 * NOT SECURITY: anyone can set a cookie. Never use these helpers to decide whether data may be
 * sent or an action is allowed: the backend checks the token on every request.
 */
/** Holds the refresh token: while it exists, the session can be continued. */
export const SESSION_COOKIE = "sarkor_session";
/** Holds the short-lived access token. */
export const ACCESS_COOKIE = "sarkor_access";

/** Paths (without the locale prefix) that need a session. `/tasks/new` is open: guests are gated at Publish. */
export const PROTECTED_PATHS = [
  "/dashboard",
  "/my",
  "/profile",
  "/deliveries",
  // TEMPORARY: the backend answers these only with a session. Guest access (M08-guest,
  // M05-public) is a pending backend requirement: docs/SARKOR_API_CHECKLIST.md §6.2.
  "/tasks",
  "/vacancies",
  "/messages",
  "/notifications",
  "/settings",
  "/wallet",
  "/onboarding",
  "/auth/register",
] as const;

/** Guest-only paths: a signed-in user is sent on to `returnUrl` or the dashboard. */
export const GUEST_ONLY_PATHS = ["/auth/login"] as const;

export const DEFAULT_AFTER_LOGIN = "/dashboard";

function matches(path: string, prefixes: readonly string[]) {
  return prefixes.some((p) => path === p || path.startsWith(`${p}/`));
}

export const isProtectedPath = (path: string) => matches(path, PROTECTED_PATHS);
export const isGuestOnlyPath = (path: string) => matches(path, GUEST_ONLY_PATHS);

/**
 * `returnUrl` is a path without the locale prefix (so it survives a language switch).
 * Only same-site paths are accepted, to avoid open redirects.
 */
export function safeReturnUrl(value: string | null | undefined): string | null {
  // Also refuses backslashes, spaces and control characters, which URL parsers treat specially.
  if (!value || !value.startsWith("/") || /[\\\u0000-\u0020]/.test(value)) return null;
  try {
    // The value gets a locale prefix later; "/..//host" (also as %2e%2e) would climb out of it.
    const url = new URL(`/_${value}`, "http://internal");
    const inside = url.host === "internal" && url.pathname.startsWith("/_/");
    return inside && !url.pathname.includes("//") ? value : null;
  } catch {
    return null;
  }
}
