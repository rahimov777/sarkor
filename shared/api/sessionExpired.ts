import { routing } from "@/i18n/routing";
import { loginHref } from "@/shared/layout/nav";
import { safeReturnUrl } from "@/shared/lib/session";
import { ApiError } from "./error";

/**
 * A 401 from any /api route means the session is over: the BFF has already cleared both cookies
 * (session.ts → signedOut). The user is sent to login once, with this page as `returnUrl`.
 * GET /me answers 401 with null (no session yet), so it never reaches this handler.
 */
let redirecting = false;

/** Splits "/tg/tasks" into the locale and the path without it. */
function currentPage(): { locale: string; path: string } {
  const { pathname, search } = window.location;
  const [, first = "", ...rest] = pathname.split("/");
  const known = (routing.locales as readonly string[]).includes(first);
  return {
    locale: known ? first : routing.defaultLocale,
    path: `${known ? `/${rest.join("/")}` : pathname}${search}`,
  };
}

export function onApiError(error: unknown) {
  if (redirecting || !(error instanceof ApiError) || error.status !== 401) return;
  const { locale, path } = currentPage();
  // Already on the login page: nothing to do, and no loop.
  if (path === "/auth/login" || path.startsWith("/auth/login?")) return;
  redirecting = true;
  const target = loginHref(safeReturnUrl(path) ?? undefined);
  // A full load drops every cached query of the expired session.
  // eslint-disable-next-line @next/next/no-location-assign-relative-destination -- see above
  window.location.assign(`/${locale}${target}`);
}
