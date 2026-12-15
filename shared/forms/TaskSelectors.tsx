"use client";

import { useTranslations } from "next-intl";
import { useId, type ReactNode } from "react";
import { RadioCard } from "@/shared/ui/Choice";
import { FieldError } from "@/shared/ui/Field";
import { SegmentedControl } from "@/shared/ui/SegmentedControl";
import { TextField } from "@/shared/ui/TextField";
import { PriceField } from "./PriceField";
import { useMaskedInput } from "./useMaskedInput";

export type TimeMode = "asap" | "today" | "exact" | "flexible";
/** date: "ddmmyyyy", time: "hhmm" (digits only; validated by the form's schema). */
export type TimeValue = { mode: TimeMode; date: string; time: string };

const groupDigits = (d: string, sizes: number[], sep: string) => {
  const parts: string[] = [];
  let at = 0;
  for (const size of sizes) {
    if (at < d.length) parts.push(d.slice(at, at + size));
    at += size;
  }
  return parts.join(sep);
};

type TimeProps = {
  value: TimeValue;
  onValueChange: (value: TimeValue) => void;
  label?: ReactNode;
  /** Line under the segment, e.g. the "will be marked as urgent" note. */
  helper?: ReactNode;
  dateError?: ReactNode;
  timeError?: ReactNode;
  /** Which segments to show, in order (2–4). Default: asap, exact, flexible (board 06). */
  modes?: readonly TimeMode[];
};

const DEFAULT_MODES: readonly TimeMode[] = ["asap", "exact", "flexible"];

/** Segment + date and time fields for an exact time (board 06). */
export function TimeSelector({
  value,
  onValueChange,
  label,
  helper,
  dateError,
  timeError,
  modes = DEFAULT_MODES,
}: TimeProps) {
  const t = useTranslations("common.time");
  const id = useId();
  const date = useMaskedInput(
    value.date,
    (d) => groupDigits(d, [2, 2, 4], "."),
    (d) => onValueChange({ ...value, date: d }),
    8,
  );
  const time = useMaskedInput(
    value.time,
    (d) => groupDigits(d, [2, 2], ":"),
    (d) => onValueChange({ ...value, time: d }),
    4,
  );
  return (
    <div className="flex flex-col gap-2">
      <span id={id} className="text-[14px] leading-6 font-semibold">
        {label ?? t("label")}
      </span>
      <SegmentedControl
        labelledBy={id}
        value={value.mode}
        onValueChange={(mode) => onValueChange({ ...value, mode })}
        options={modes.map((mode) => ({ value: mode, label: t(mode) }))}
      />
      {helper && <span className="text-sm text-text-secondary">{helper}</span>}
      {value.mode === "exact" && (
        <div className="flex flex-wrap gap-3 pt-1">
          <div className="min-w-38 flex-1">
            <TextField
              {...date}
              label={t("date")}
              icon="calendar"
              inputMode="numeric"
              autoComplete="off"
              error={dateError}
            />
          </div>
          <div className="min-w-38 flex-1">
            <TextField
              {...time}
              label={t("time")}
              icon="clock"
              inputMode="numeric"
              autoComplete="off"
              error={timeError}
            />
          </div>
        </div>
      )}
    </div>
  );
}

export type BudgetMode = "offers" | "fixed";
export type BudgetValue = { mode: BudgetMode; amount: number | null };

type BudgetProps = {
  value: BudgetValue;
  onValueChange: (value: BudgetValue) => void;
  error?: ReactNode;
  amountError?: ReactNode;
};

/** Two radio cards; "fixed price" reveals the price field (board 06, M04-Create-details). */
export function BudgetSelector({ value, onValueChange, error, amountError }: BudgetProps) {
  const t = useTranslations("common.budget");
  const name = useId();
  const card = (mode: BudgetMode) => ({
    name,
    checked: value.mode === mode,
    onChange: () => onValueChange({ ...value, mode }),
  });
  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="pb-1.5 text-[14px] leading-6 font-semibold">{t("label")}</legend>
      <RadioCard {...card("offers")} title={t("offers")} description={t("offersNote")} />
      <RadioCard {...card("fixed")} title={t("fixed")} description={t("fixedNote")} />
      {value.mode === "fixed" && (
        <PriceField
          label={t("amount")}
          value={value.amount}
          onValueChange={(amount) => onValueChange({ ...value, amount })}
          error={amountError}
        />
      )}
      {error && <FieldError>{error}</FieldError>}
    </fieldset>
  );
}
