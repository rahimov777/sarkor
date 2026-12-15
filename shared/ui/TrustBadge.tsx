"use client";

import { useTranslations } from "next-intl";
import { useState } from "react";
import { cn } from "@/shared/lib/cn";
import { badgeClass } from "./Badge";
import { Button } from "./Button";
import { Icon } from "./icons";
import { Sheet } from "./Sheet";

/** 0 New (no badge), 1 Confirmed, 2 Verified (only if the API returns it, Q7), 3 Trusted. */
export type TrustLevel = 0 | 1 | 2 | 3;

const styles: Record<1 | 2 | 3, string> = {
  1: "border-border bg-trust-1-subtle text-trust-1",
  2: "border-transparent bg-trust-2-subtle text-trust-2",
  3: "border-transparent bg-trust-3 text-on-primary",
};

function TrustLabel({ level }: { level: 1 | 2 | 3 }) {
  const t = useTranslations("trust");
  return (
    <span className={cn(badgeClass, styles[level])}>
      <Icon name="shield-check" size={14} strokeWidth={2} />
      {t(`level${level}`)}
    </span>
  );
}

type Props = {
  level: TrustLevel;
  /** Shown next to the badge inside the explanation. */
  userName?: string;
  /** Whether level 2 exists in this release (Q7). From data, never decided here. */
  showVerifiedLevel?: boolean;
  /** Where the invisible touch area grows; "down" when another target sits right above. */
  hit?: "center" | "down";
};

/** Tapping the badge opens the explanation sheet/dialog (board 08). */
export function TrustBadge({
  level,
  userName,
  showVerifiedLevel = false,
  hit = "center",
}: Props) {
  const t = useTranslations("trust");
  const [open, setOpen] = useState(false);
  if (level === 0) return null;
  return (
    <>
      <button
        type="button"
        aria-label={t("badgeLabel", { level: t(`level${level}`) })}
        aria-haspopup="dialog"
        onClick={() => setOpen(true)}
        className={cn(badgeClass, styles[level], hit === "down" ? "hit-44-down" : "hit-44")}
      >
        <Icon name="shield-check" size={14} strokeWidth={2} />
        {t(`level${level}`)}
      </button>
      <TrustInfoSheet
        open={open}
        onOpenChange={setOpen}
        level={level}
        userName={userName}
        showVerifiedLevel={showVerifiedLevel}
      />
    </>
  );
}

type SheetProps = Required<Pick<Props, "level">> &
  Omit<Props, "level" | "hit"> & { open: boolean; onOpenChange: (open: boolean) => void };

/** Levels and criteria follow the WA-04 proposal; final names and criteria are open (Q6). */
export function TrustInfoSheet({
  open,
  onOpenChange,
  level,
  userName,
  showVerifiedLevel,
}: SheetProps) {
  const t = useTranslations("trust");
  const levels = ([0, 1, 2, 3] as const).filter((l) => l !== 2 || showVerifiedLevel);
  return (
    <Sheet
      open={open}
      onOpenChange={onOpenChange}
      title={t("title")}
      footer={
        <Button
          variant="secondary"
          className="min-h-13 w-full lg:min-h-11 lg:w-auto"
          onClick={() => onOpenChange(false)}
        >
          {t("understood")}
        </Button>
      }
    >
      {level !== 0 && (
        <div className="flex flex-wrap items-center gap-3">
          <TrustLabel level={level} />
          {userName && (
            <span className="text-[14px] leading-6 text-text-secondary">{userName}</span>
          )}
        </div>
      )}
      <p className="text-body">{t("intro")}</p>
      <dl className="flex flex-col gap-3.5">
        {levels.map((l) => (
          <div key={l} className="flex items-start gap-3 border-t border-divider pt-2.5">
            <dt className="w-[120px] shrink-0">
              {l === 0 ? (
                <span className="text-[13px] leading-6 font-semibold text-text-secondary">
                  {t("level0")}
                </span>
              ) : (
                <TrustLabel level={l} />
              )}
            </dt>
            <dd className="min-w-0 text-sm">{t(`criteria${l}`)}</dd>
          </div>
        ))}
      </dl>
    </Sheet>
  );
}
