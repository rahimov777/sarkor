import { useTranslations } from "next-intl";
import type { ReactNode } from "react";
import { Link } from "@/i18n/navigation";
import { cn } from "@/shared/lib/cn";
import { Icon } from "@/shared/ui/icons";

/* PageContainer, TwoColumns, Breadcrumbs. */

/** Gutters 16 / 24 (sm) / 32 (md and above), max 1200 including the gutters. */
export function PageContainer({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div
      className={cn(
        "mx-auto flex w-full max-w-[1200px] flex-col gap-4 px-4 py-4 sm:px-6 md:px-8 lg:gap-6 lg:pt-8 lg:pb-12",
        className,
      )}
    >
      {children}
    </div>
  );
}

/** Main + sticky context column from lg; they stack when there isn't room (D05). */
export function TwoColumns({
  children,
  aside,
  asideLabel,
}: {
  children: ReactNode;
  aside: ReactNode;
  asideLabel: string;
}) {
  return (
    <div className="flex flex-col gap-4 lg:flex-row lg:flex-wrap lg:items-start lg:gap-6">
      <div className="flex min-w-0 flex-col gap-4 lg:flex-[999_1_560px]">{children}</div>
      <aside
        aria-label={asideLabel}
        className="flex min-w-0 flex-col gap-4 lg:sticky lg:top-6 lg:flex-[1_1_360px]"
      >
        {aside}
      </aside>
    </div>
  );
}

type Crumb = { label: string; href?: string };

/** Desktop only; on mobile the app bar's back arrow is the one way back (§5.3). */
export function Breadcrumbs({ items }: { items: Crumb[] }) {
  const t = useTranslations("common.nav");
  return (
    <nav aria-label={t("breadcrumbs")} className="hidden lg:block">
      <ol className="flex flex-wrap items-center gap-2 text-[14px] leading-6 text-text-secondary">
        {items.map((item, i) => (
          <li key={item.label} className="flex items-center gap-2">
            {i > 0 && <Icon name="chevron-right" size={14} />}
            {item.href ? (
              <Link
                href={item.href}
                className="hit-44 rounded-[4px] text-primary-hover hover:text-primary-strong"
              >
                {item.label}
              </Link>
            ) : (
              <span aria-current="page">{item.label}</span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}
