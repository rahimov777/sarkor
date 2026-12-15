import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import { hasLocale, NextIntlClientProvider } from "next-intl";
import { notFound } from "next/navigation";
import { locale as rootLocale } from "next/root-params";
import { routing } from "@/i18n/routing";
import { ToastProvider } from "@/shared/ui/Toast";
import { QueryProvider } from "@/shared/api/QueryProvider";
import "../globals.css";

/** Board 02: Inter only, weights 400 + 600, with Cyrillic Extended for the Tajik letters. */
const inter = Inter({
  subsets: ["latin", "cyrillic", "cyrillic-ext"],
  weight: ["400", "600"],
  variable: "--font-inter",
  display: "swap",
  fallback: ["Noto Sans", "system-ui", "sans-serif"],
});

export const metadata: Metadata = {
  title: "Sarkor",
};

/** `viewport-fit=cover` lets layouts pad bars with env(safe-area-inset-*) in PWA standalone mode. */
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  // Android: the on-screen keyboard shrinks the page, so sticky bars move above it (§8.3).
  interactiveWidget: "resizes-content",
};

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export default async function LocaleLayout({ children }: LayoutProps<"/[locale]">) {
  const locale = await rootLocale();
  if (!hasLocale(routing.locales, locale)) notFound();

  return (
    <html lang={locale} className={inter.variable}>
      <body>
        <NextIntlClientProvider>
          <QueryProvider>
            <ToastProvider>{children}</ToastProvider>
          </QueryProvider>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
