import { useTranslations } from "next-intl";
import type { ReactNode } from "react";
import { cn } from "@/shared/lib/cn";
import { STATUS_ICON, statusRole, type Status, type StatusRole } from "@/shared/lib/status";
import { Icon, type IconName } from "./icons";

/** Shared badge box (boards 01, 07): 3/8 padding, radius 8, 13/16 600, 14px icon. */
export const badgeClass =
  "inline-flex items-center gap-1 whitespace-nowrap rounded-sm border px-2 py-[3px] text-caption font-semibold";

type Tone = StatusRole | "urgent" | "plain";

const tones: Record<Tone, string> = {
  info: "bg-info-subtle text-info-strong",
  primary: "bg-primary-subtle text-primary-strong",
  warning: "bg-warning-subtle text-warning-strong",
  success: "bg-success-subtle text-success-strong",
  neutral: "bg-surface-alt text-text-secondary",
  danger: "bg-danger-subtle text-danger-strong",
  urgent: "bg-accent-urgent-subtle text-accent-urgent-strong",
  plain: "bg-surface-alt text-text-primary",
};

type BadgeProps = { tone?: Tone; icon?: IconName; children: ReactNode };

/** Info chip by default (board 07). */
export function Badge({ tone = "plain", icon, children }: BadgeProps) {
  return (
    <span className={cn(badgeClass, "border-transparent", tones[tone])}>
      {icon && <Icon name={icon} size={14} strokeWidth={2} />}
      {children}
    </span>
  );
}

/** Always icon + text, never colour alone (§9.3). */
export function StatusBadge({ status }: { status: Status }) {
  const t = useTranslations("common.status");
  const role = statusRole(status);
  return (
    <Badge tone={role} icon={STATUS_ICON[role]}>
      {t(status)}
    </Badge>
  );
}

export type TaskType = "urgent" | "one_time" | "delivery";

const typeIcon = { urgent: "zap", one_time: "clipboard-list", delivery: "truck" } as const;

export function TypeBadge({ type }: { type: TaskType }) {
  const t = useTranslations("common.taskType");
  return (
    <Badge tone={type === "urgent" ? "urgent" : "plain"} icon={typeIcon[type]}>
      {t(type)}
    </Badge>
  );
}

/** «Телефон тасдиқ шудааст» */
export function VerifiedIndicator() {
  const t = useTranslations("trust");
  return (
    <span className="inline-flex items-center gap-1 text-sm text-success-strong">
      <Icon name="check-circle" size={16} />
      {t("phoneVerified")}
    </span>
  );
}
