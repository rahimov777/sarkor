import { useTranslations } from "next-intl";
import type { ReactNode } from "react";
import { cn } from "@/shared/lib/cn";
import { cardClass } from "./Cards";
import { Icon, type IconName } from "./icons";

/* Banner, OfflineIndicator, EmptyState, ErrorState, Progress (boards 08, 09). */

type BannerTone = "info" | "warning" | "safety" | "moderation" | "danger" | "success" | "neutral";

const banners: Record<BannerTone, [string, string, IconName]> = {
  info: ["bg-info-subtle", "text-info-strong", "lock"],
  warning: ["bg-warning-subtle", "text-warning-strong", "alert-triangle"],
  safety: ["bg-primary-subtle", "text-primary-strong", "shield-check"],
  moderation: ["bg-warning-subtle", "text-warning-strong", "hourglass"],
  danger: ["bg-danger-subtle", "text-danger-strong", "alert-circle"],
  success: ["bg-success-subtle", "text-success-strong", "check-circle"],
  neutral: ["bg-surface-alt", "text-text-secondary", "minus-circle"],
};

type BannerProps = {
  tone: BannerTone;
  title?: ReactNode;
  children: ReactNode;
  /** One optional secondary button. */
  action?: ReactNode;
  icon?: IconName;
};

export function Banner({ tone, title, children, action, icon }: BannerProps) {
  const [bg, color, defaultIcon] = banners[tone];
  return (
    <div
      role={tone === "danger" ? "alert" : "note"}
      className={cn("flex w-full items-start gap-3 rounded-md px-3.5 py-3", bg)}
    >
      <Icon name={icon ?? defaultIcon} className={color} />
      <div className="flex min-w-0 flex-1 flex-col gap-0.5 text-text-primary">
        {title && <b className="text-body font-semibold">{title}</b>}
        <span className="text-sm wrap-break-word">{children}</span>
        {action && <div className="pt-1">{action}</div>}
      </div>
    </div>
  );
}

/** Bar at the top of the screen while there is no connection. */
export function OfflineIndicator() {
  const t = useTranslations("common.offline");
  return (
    <div
      role="status"
      className="flex items-center gap-2 bg-text-primary px-4 py-2 text-sm text-on-primary"
    >
      <Icon name="wifi-off" size={16} />
      <span className="min-w-0">{t("bar")}</span>
    </div>
  );
}

type EmptyProps = {
  icon: IconName;
  title: string;
  text: string;
  /** Exactly one action. */
  action: ReactNode;
};

export function EmptyState({ icon, title, text, action }: EmptyProps) {
  return (
    <div className="flex w-full flex-col items-center gap-2.5 rounded-md border border-border bg-surface px-5 py-8 text-center">
      <span className="flex size-16 items-center justify-center rounded-full bg-primary-subtle text-primary-strong">
        <Icon name={icon} size={28} />
      </span>
      <h3 className="text-[17px] leading-6 font-semibold">{title}</h3>
      <p className="text-[15px] leading-[22px] text-text-secondary">{text}</p>
      <div className="max-w-full pt-1.5">{action}</div>
    </div>
  );
}

type FullErrorProps = {
  icon?: IconName;
  title: string;
  text: string;
  /** Retry button. */
  action: ReactNode;
  /** Link home. */
  link?: ReactNode;
};

export function ErrorState({ icon = "wifi-off", title, text, action, link }: FullErrorProps) {
  return (
    <div
      role="alert"
      className="flex w-full flex-1 flex-col items-center justify-center gap-3 px-2 py-8 text-center"
    >
      <span className="flex size-18 items-center justify-center rounded-full bg-danger-subtle text-danger-strong">
        <Icon name={icon} size={32} />
      </span>
      <h2 className="text-h2 font-semibold">{title}</h2>
      <p className="text-body text-text-secondary">{text}</p>
      {action}
      {link}
    </div>
  );
}

type InlineErrorProps = { title: string; text: string; action: ReactNode };

/** For one widget or list; the rest of the page keeps working. */
export function InlineError({ title, text, action }: InlineErrorProps) {
  return (
    <div role="alert" className={cardClass}>
      <div className="flex items-start gap-3">
        <Icon name="alert-circle" className="text-danger" />
        <div className="flex min-w-0 flex-1 flex-col items-start gap-2">
          <b className="text-body font-semibold">{title}</b>
          <span className="text-[14px] leading-6 text-text-secondary">{text}</span>
          {action}
        </div>
      </div>
    </div>
  );
}

/** Wizard step text. The bar is ProgressBar. */
export function StepLabel({ step, total }: { step: number; total: number }) {
  const t = useTranslations("common.wizard");
  return (
    <span className="text-sm font-semibold tabular-nums">{t("step", { step, total })}</span>
  );
}

export function ProgressBar({ step, total }: { step: number; total: number }) {
  const t = useTranslations("common.wizard");
  return (
    <div
      role="progressbar"
      aria-valuenow={step}
      aria-valuemin={1}
      aria-valuemax={total}
      aria-label={t("step", { step, total })}
      className="h-1 rounded-full bg-surface-alt"
    >
      <span
        className="block h-1 rounded-full bg-primary"
        style={{ width: `${Math.round((step / total) * 100)}%` }}
      />
    </div>
  );
}
