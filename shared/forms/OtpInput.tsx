"use client";

import { useTranslations } from "next-intl";
import { useId, useRef, type ReactNode } from "react";
import { cn } from "@/shared/lib/cn";
import { FieldError } from "@/shared/ui/Field";
import { Icon } from "@/shared/ui/icons";

type Props = {
  /** Digits entered so far. Always filled left to right. */
  value: string;
  onValueChange: (value: string) => void;
  onComplete?: (value: string) => void;
  /** Accessible name of the group, e.g. «Рамзи гирифтан». */
  label: string;
  length?: number;
  /** Error text, e.g. «Рамз нодуруст аст. 2 кӯшиш монд.» */
  error?: ReactNode;
  /** Locked: boxes disabled, empty and grey. Pair it with `error`. */
  locked?: boolean;
  disabled?: boolean;
  /** Line under the boxes, e.g. the resend timer. */
  hint?: ReactNode;
};

/** OTP and delivery codes (board 06): separate 56x64 boxes; a pasted or autofilled code fills them all. */
export function OtpInput({
  value,
  onValueChange,
  onComplete,
  label,
  length = 4,
  error,
  locked,
  disabled,
  hint,
}: Props) {
  const t = useTranslations("common.fields");
  const refs = useRef<(HTMLInputElement | null)[]>([]);
  const messageId = useId();
  const off = locked || disabled;

  const focus = (i: number) => refs.current[Math.max(0, Math.min(i, length - 1))]?.focus();

  function commit(next: string, caret: number) {
    const clean = next.slice(0, length);
    onValueChange(clean);
    focus(caret);
    if (clean.length === length && clean !== value) onComplete?.(clean);
  }

  function insert(index: number, text: string) {
    const digits = text.replace(/\D/g, "").slice(0, length);
    if (!digits) return;
    // A whole code (paste, SMS autofill) replaces everything.
    const start = digits.length === length ? 0 : Math.min(index, value.length);
    const next = value.slice(0, start) + digits + value.slice(start + digits.length);
    commit(next, start + digits.length);
  }

  return (
    <div
      role="group"
      aria-label={label}
      aria-describedby={error || hint ? messageId : undefined}
      className="flex w-full flex-col gap-2"
      // 56px boxes with 12px gaps, as drawn for 4 digits; longer codes shrink on narrow phones.
      style={{ maxWidth: length * 56 + (length - 1) * 12 }}
    >
      <div className={cn("flex", length > 4 ? "gap-1 min-[360px]:gap-2 sm:gap-3" : "gap-3")}>
        {Array.from({ length }, (_, i) => (
          <input
            key={i}
            ref={(el) => {
              refs.current[i] = el;
            }}
            data-focus-proxy=""
            value={locked ? "" : (value[i] ?? "")}
            disabled={off}
            inputMode="numeric"
            autoComplete={i === 0 ? "one-time-code" : "off"}
            aria-label={t("codeDigit", { index: i + 1, total: length })}
            aria-invalid={error ? true : undefined}
            onFocus={(e) => {
              if (i > value.length) focus(value.length);
              else e.target.select();
            }}
            onChange={(e) => {
              const current = value[i] ?? "";
              let text = e.target.value;
              // Typing next to an existing digit: keep the new one.
              if (text.length === 2 && current) text = text.replace(current, "") || current;
              insert(i, text);
            }}
            onPaste={(e) => {
              e.preventDefault();
              insert(i, e.clipboardData.getData("text"));
            }}
            onKeyDown={(e) => {
              if (e.key === "Backspace") {
                e.preventDefault();
                const at = value[i] ? i : i - 1;
                if (at >= 0) commit(value.slice(0, at) + value.slice(at + 1), at);
              } else if (e.key === "ArrowLeft") {
                e.preventDefault();
                focus(i - 1);
              } else if (e.key === "ArrowRight") {
                e.preventDefault();
                focus(i + 1);
              }
            }}
            className={cn(
              "h-16 w-14 min-w-0 rounded-sm border text-center text-code font-semibold tabular-nums",
              off
                ? "border-border bg-surface-alt text-text-disabled"
                : cn(
                    "bg-surface text-text-primary",
                    error
                      ? "border-2 border-danger"
                      : "border-border-strong focus:border-2 focus:border-primary",
                    "focus:shadow-field",
                  ),
            )}
          />
        ))}
      </div>
      {error ? (
        <FieldError id={messageId}>
          <span className="tabular-nums">{error}</span>
        </FieldError>
      ) : (
        hint && (
          <p id={messageId} className="flex items-start gap-1.5 text-sm text-text-secondary">
            <Icon name="clock" size={16} className="mt-0.5" />
            <span className="tabular-nums">{hint}</span>
          </p>
        )
      )}
    </div>
  );
}
