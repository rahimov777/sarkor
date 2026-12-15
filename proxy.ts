import createMiddleware from "next-intl/middleware";
import { NextResponse, type NextRequest } from "next/server";
import { routing } from "./i18n/routing";
import {
  DEFAULT_AFTER_LOGIN,
  SESSION_COOKIE,
  isGuestOnlyPath,
  isProtectedPath,
  safeReturnUrl,
} from "./shared/lib/session";

const handleI18n = createMiddleware(routing);

const localePattern = new RegExp(`^/(${routing.locales.join("|")})(/.*)?$`);

/**
 * 1. Locale routing (next-intl): adds the prefix and remembers the choice in a cookie.
 * 2. "Has a session cookie?" redirects only (plan §9.6).
 *
 * NOT SECURITY: anyone can set this cookie. These redirects are a UX convenience.
 * Authentication and authorization must be enforced by the backend on every request.
 */
export default function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const match = pathname.match(localePattern);

  if (match) {
    const locale = match[1];
    const path = match[2] ?? "/";
    const hasSession = request.cookies.has(SESSION_COOKIE);

    if (!hasSession && isProtectedPath(path)) {
      const url = new URL(`/${locale}/auth/login`, request.url);
      url.searchParams.set("returnUrl", `${path}${search}`);
      return NextResponse.redirect(url);
    }

    if (hasSession && isGuestOnlyPath(path)) {
      const target =
        safeReturnUrl(request.nextUrl.searchParams.get("returnUrl")) ?? DEFAULT_AFTER_LOGIN;
      return NextResponse.redirect(new URL(`/${locale}${target}`, request.url));
    }
  }

  return handleI18n(request);
}

export const config = {
  // next-intl's documented matcher: skip API routes, Next internals and files (paths with a dot).
  matcher: "/((?!api|trpc|_next|_vercel|.*\\..*).*)",
};
