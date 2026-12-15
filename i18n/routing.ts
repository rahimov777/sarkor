import { defineRouting } from "next-intl/routing";

/**
 * Locales (WA-12): Tajik is the default, Russian second. The prefix is always in the URL.
 * First visit: NEXT_LOCALE cookie → Accept-Language → `tg` (next-intl's built-in detection).
 */
export const routing = defineRouting({
  locales: ["tg", "ru"],
  defaultLocale: "tg",
  localePrefix: "always",
});

export type AppLocale = (typeof routing.locales)[number];
