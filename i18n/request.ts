import { hasLocale } from "next-intl";
import { getRequestConfig } from "next-intl/server";
import { notFound } from "next/navigation";
import { locale as rootLocale } from "next/root-params";
import { namespaces } from "./namespaces";
import { routing, type AppLocale } from "./routing";

async function loadMessages(locale: AppLocale) {
  const entries = await Promise.all(
    namespaces.map(
      async (ns) =>
        [ns, (await import(`../messages/${locale}/${ns}.json`)).default] as const,
    ),
  );
  return Object.fromEntries(entries);
}

/**
 * Uses next/root-params (the setup next-intl recommends with Cache Components),
 * so no setRequestLocale() calls are needed in pages.
 */
export default getRequestConfig(async ({ locale: explicitLocale }) => {
  const requested = explicitLocale ?? (await rootLocale());
  if (!hasLocale(routing.locales, requested)) notFound();

  return {
    locale: requested,
    messages: await loadMessages(requested),
    timeZone: "Asia/Dushanbe",
  };
});
