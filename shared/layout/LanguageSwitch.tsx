"use client";

import { useLocale, useTranslations } from "next-intl";
import { useTransition } from "react";
import { usePathname, useRouter } from "@/i18n/navigation";
import { routing, type AppLocale } from "@/i18n/routing";
import { cn } from "@/shared/lib/cn";

/**
 * Segmented ТҶ / РУ switch (board M08 header): surface-alt track, 36px tall buttons.
 * Keeps the user on the same page, including the query string (filters, mock state).
 */
export function LanguageSwitch({ className }: { className?: string }) {
  const t = useTranslations("common.language");
  const locale = useLocale();
  const pathname = usePathname();
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  function select(next: AppLocale) {
    if (next === locale) return;
    const query = Object.fromEntries(new URLSearchParams(window.location.search));
    startTransition(() => {
      router.replace({ pathname, query }, { locale: next, scroll: false });
    });
  }

  return (
    <div
      role="group"
      aria-label={t("label")}
      aria-busy={isPending || undefined}
      className={cn("flex gap-0.5 rounded-[10px] bg-surface-alt p-[3px]", className)}
    >
      {routing.locales.map((value) => {
        const active = value === locale;
        return (
          <button
            key={value}
            type="button"
            lang={value}
            aria-pressed={active}
            onClick={() => select(value)}
            className={cn(
              // 40x36 as drawn; the ::before makes each touch area 44x44. The buttons are 2px apart,
              // so each grows 1px inwards and 3px outwards: the areas meet and never overlap.
              "relative h-9 w-10 rounded-sm text-caption font-semibold before:absolute before:-inset-y-1 before:content-[''] first:before:-left-[3px] first:before:-right-px last:before:-left-px last:before:-right-[3px]",
              active
                ? "bg-surface text-text-primary shadow-e1"
                : "bg-transparent text-text-secondary",
            )}
          >
            {t(value)}
          </button>
        );
      })}
    </div>
  );
}
