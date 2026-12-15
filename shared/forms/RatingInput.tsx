"use client";

import { useTranslations } from "next-intl";
import { useId } from "react";
import { cn } from "@/shared/lib/cn";
import { FieldError } from "@/shared/ui/Field";
import { Icon } from "@/shared/ui/icons";

const VALUES = [1, 2, 3, 4, 5] as const;
export type RatingValue = (typeof VALUES)[number];

type Props = {
  value: RatingValue | null;
  onValueChange: (value: RatingValue) => void;
  label: string;
  /** Required error, e.g. «Баҳо гузоред — ин ҳатмист». */
  error?: string;
  name?: string;
};

/** Five 40px stars with labels under them (board 06). Native radios, so arrow keys work. */
export function RatingInput({ value, onValueChange, label, error, name }: Props) {
  const t = useTranslations("common.ratings");
  const auto = useId();
  const messageId = `${auto}-msg`;
  return (
    <div className="flex flex-col gap-2">
      <div
        role="radiogroup"
        aria-label={label}
        aria-required="true"
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? messageId : undefined}
        className="flex gap-1"
      >
        {VALUES.map((v) => (
          <label
            key={v}
            className="focus-ring-within relative flex w-13 min-w-0 cursor-pointer flex-col items-center gap-1 rounded-sm"
          >
            <input
              type="radio"
              data-focus-proxy=""
              className="sr-only"
              name={name ?? auto}
              checked={value === v}
              onChange={() => onValueChange(v)}
            />
            <Icon
              name="star"
              size={40}
              strokeWidth={1.5}
              filled={value !== null && v <= value}
              className={value !== null && v <= value ? undefined : "text-border-strong"}
            />
            <span
              className={cn(
                "max-w-full text-center text-xs",
                value === v ? "font-semibold text-text-primary" : "text-text-secondary",
              )}
            >
              {t(`${v}`)}
            </span>
          </label>
        ))}
      </div>
      {error && <FieldError id={messageId}>{error}</FieldError>}
    </div>
  );
}
