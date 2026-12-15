import { useLocale, useTranslations } from "next-intl";
import type { ReactNode } from "react";
import { cn } from "@/shared/lib/cn";
import { currencyLabel, formatNumber } from "@/shared/lib/format";
import { Icon, type IconName } from "./icons";

/* Avatar, Price, Rating, StatsRow, Meta, Chip, KeyValueRow (board 07, M05-Task-assignee). */

export type AvatarTint = 1 | 2 | 3 | "trust-2";

const avatarSizes = {
  S: "size-8 text-[13px]",
  /** 36px: desktop header menu. */
  header: "size-9 text-[15px]",
  M: "size-10 text-[15px]",
  /** 48px: offer card, full user card. */
  L: "size-12 text-[17px]",
  XL: "size-16 text-[22px]",
};

const tints: Record<AvatarTint, string> = {
  1: "bg-avatar-1 text-primary-strong",
  2: "bg-avatar-2 text-primary-strong",
  3: "bg-avatar-3 text-primary-strong",
  "trust-2": "bg-trust-2-subtle text-trust-2",
};

type AvatarProps = {
  /** Initials come from the name. Without a name the empty placeholder is drawn. */
  name?: string;
  src?: string;
  size?: keyof typeof avatarSizes;
  tint?: AvatarTint;
};

/** Decorative: the name is always written next to it. */
export function Avatar({ name, src, size = "M", tint = 1 }: AvatarProps) {
  const box = cn(
    "flex shrink-0 items-center justify-center overflow-hidden rounded-full font-semibold",
    avatarSizes[size],
  );
  if (src) {
    return (
      <span aria-hidden="true" className={box}>
        {/* eslint-disable-next-line @next/next/no-img-element -- user photo from mock data */}
        <img src={src} alt="" className="size-full object-cover" />
      </span>
    );
  }
  if (!name) {
    return (
      <span aria-hidden="true" className={cn(box, "bg-placeholder text-placeholder-icon")}>
        <Icon name="user" size={size === "XL" ? 28 : size === "L" ? 24 : 20} />
      </span>
    );
  }
  const initials = name
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join("");
  return (
    <span aria-hidden="true" className={cn(box, tints[tint])}>
      {initials}
    </span>
  );
}

const priceSizes = {
  S: ["text-[16px] leading-5", "text-[14px]"],
  /** Cards: 18/24, 20/28 from lg. */
  M: ["text-price lg:text-price-lg", "text-[14px]"],
  /** Offer card: 20/28. */
  L: ["text-price-lg", "text-[16px]"],
} as const;

type PriceProps = { amount: number; from?: boolean; size?: keyof typeof priceSizes };

export function Price({ amount, from, size = "M" }: PriceProps) {
  const locale = useLocale();
  const t = useTranslations("common");
  return (
    <span className={cn("whitespace-nowrap font-semibold tabular-nums", priceSizes[size][0])}>
      {from && (
        <span className="text-[14px] font-normal text-text-secondary">{t("priceFrom")} </span>
      )}
      {formatNumber(amount)}{" "}
      <span className={cn("font-normal", priceSizes[size][1])}>{currencyLabel(locale)}</span>
    </span>
  );
}

/** 4.9 → «4,9» in both languages. */
export const formatRating = (value: number) => value.toFixed(1).replace(".", ",");

type RatingProps = { value: number; reviews: number; /** «(12)» instead of «(37 шарҳ)». */ short?: boolean };

export function Rating({ value, reviews, short }: RatingProps) {
  const t = useTranslations("reviews");
  return (
    <span className="inline-flex items-center gap-1 text-sm text-text-primary">
      <Icon name="star" size={16} strokeWidth={1.5} filled />
      <b className="font-semibold tabular-nums">{formatRating(value)}</b>
      <span className="text-text-secondary tabular-nums">
        ({short ? reviews : t("count", { count: reviews })})
      </span>
    </span>
  );
}

export function StatsRow({ jobs, rating, reviews }: { jobs: number; rating: number; reviews: number }) {
  const t = useTranslations("profile.stats");
  const items = [
    [formatNumber(jobs), t("jobs", { count: jobs })],
    [formatRating(rating), t("rating")],
    [formatNumber(reviews), t("reviews", { count: reviews })],
  ];
  return (
    <ul className="flex flex-wrap gap-x-6 gap-y-2">
      {items.map(([value, label]) => (
        <li key={label} className="flex flex-col">
          <b className="text-[20px] leading-7 font-semibold tabular-nums">{value}</b>
          <span className="text-[13px] leading-6 text-text-secondary">{label}</span>
        </li>
      ))}
    </ul>
  );
}

/** 16px icon + 14/20 text in meta rows. */
export function Meta({ icon, children }: { icon: IconName; children: ReactNode }) {
  return (
    <span className="inline-flex min-w-0 items-center gap-1 text-sm text-text-secondary tabular-nums">
      <Icon name={icon} size={16} />
      <span className="min-w-0">{children}</span>
    </span>
  );
}

const chipClass =
  "hit-44 inline-flex min-h-9 items-center gap-1.5 rounded-sm border px-3 py-1.5 text-sm font-semibold";
const chipOn = "border-primary bg-primary-subtle text-primary-strong";

type ChipProps = { selected: boolean; onClick: () => void; children: ReactNode };

export function FilterChip({ selected, onClick, children }: ChipProps) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onClick}
      className={cn(
        chipClass,
        selected ? chipOn : "border-border-strong bg-surface text-text-primary",
      )}
    >
      {selected && <Icon name="check" size={16} strokeWidth={2} />}
      {children}
    </button>
  );
}

/** Active filter: the whole chip removes it. */
export function RemovableChip({ onRemove, children }: { onRemove: () => void; children: string }) {
  const t = useTranslations("common.actions");
  return (
    <button
      type="button"
      aria-label={t("removeItem", { item: children })}
      onClick={onRemove}
      className={cn(chipClass, chipOn)}
    >
      {children}
      <Icon name="x" size={16} strokeWidth={2} />
    </button>
  );
}

type KeyValueProps = { icon: IconName; label: ReactNode; children: ReactNode };

/** 20px icon + 13px key + 16px value. */
export function KeyValueRow({ icon, label, children }: KeyValueProps) {
  return (
    <div className="flex items-start gap-3">
      <Icon name={icon} className="text-text-secondary" />
      <div className="flex min-w-0 flex-col">
        <span className="text-[13px] leading-4 text-text-secondary">{label}</span>
        <span className="text-body wrap-break-word">{children}</span>
      </div>
    </div>
  );
}
