"use client";

import { useLocale } from "next-intl";
import type { ReactNode } from "react";
import { currencyLabel, formatNumber } from "@/shared/lib/format";
import { TextField } from "@/shared/ui/TextField";
import { useMaskedInput } from "./useMaskedInput";

type Props = {
  value: number | null;
  onValueChange: (value: number | null) => void;
  label: ReactNode;
  helper?: ReactNode;
  error?: ReactNode;
  disabled?: boolean;
  name?: string;
  onBlur?: () => void;
};

/** Whole somoni, space as the thousands separator, currency after the amount (board 06). */
export function PriceField({ value, onValueChange, ...rest }: Props) {
  const locale = useLocale();
  const mask = useMaskedInput(
    value === null ? "" : String(value),
    (d) => (d === "" ? "" : formatNumber(Number(d))),
    (d) => onValueChange(d === "" ? null : Number(d)),
    7,
  );
  return (
    <TextField
      {...rest}
      {...mask}
      inputMode="numeric"
      autoComplete="off"
      suffix={<span className="text-text-secondary">{currencyLabel(locale)}</span>}
    />
  );
}
