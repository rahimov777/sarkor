"use client";

import { useTranslations } from "next-intl";
import type { ReactNode } from "react";
import { formatPhoneMask, phoneDigits } from "@/shared/lib/format";
import { TextField } from "@/shared/ui/TextField";
import { useMaskedInput } from "./useMaskedInput";

type Props = {
  /** The 9 national digits, without +992. */
  value: string;
  onValueChange: (digits: string) => void;
  label?: ReactNode;
  helper?: ReactNode;
  error?: ReactNode;
  disabled?: boolean;
  name?: string;
  onBlur?: () => void;
};

/** Fixed +992 prefix, mask XX XXX XX XX, numeric keyboard (board 06). */
export function PhoneField({ value, onValueChange, label, ...rest }: Props) {
  const t = useTranslations("common.fields");
  // 12 raw digits, so a pasted "+992 93 …" is normalised instead of cut off.
  const mask = useMaskedInput(value, formatPhoneMask, (d) => onValueChange(phoneDigits(d)), 12);
  return (
    <TextField
      {...rest}
      {...mask}
      label={label ?? t("phone")}
      type="tel"
      inputMode="numeric"
      autoComplete="tel-national"
      placeholder="XX XXX XX XX"
      prefix={
        <span className="border-r border-border pr-2.5 font-semibold tabular-nums">+992</span>
      }
    />
  );
}
