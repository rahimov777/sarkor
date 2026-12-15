import type { AppLocale } from "@/i18n/routing";
import { DEFAULT_AFTER_LOGIN, safeReturnUrl } from "@/shared/lib/session";

/**
 * Full page load, used whenever the session changes: it drops the query cache and the router's
 * prefetched pages, so nothing from the previous user or signed-out state survives.
 */
export function hardNavigate(locale: AppLocale, path: string) {
  // eslint-disable-next-line @next/next/no-location-assign-relative-destination -- see above
  window.location.assign(`/${locale}${path === "/" ? "" : path}`);
}

export const afterLogin = (returnUrl: string | null) =>
  safeReturnUrl(returnUrl) ?? DEFAULT_AFTER_LOGIN;

export function withReturnUrl(path: string, returnUrl: string | null) {
  const safe = safeReturnUrl(returnUrl);
  return safe ? `${path}?returnUrl=${encodeURIComponent(safe)}` : path;
}
