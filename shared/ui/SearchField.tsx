"use client";

import { useTranslations } from "next-intl";
import { useRef, type ReactNode } from "react";
import { Icon } from "./icons";
import { TextField } from "./TextField";

type Props = {
  value: string;
  onValueChange: (value: string) => void;
  label: ReactNode;
  placeholder?: string;
};

/** Board 06: search icon, clear button while there is text. */
export function SearchField({ value, onValueChange, label, placeholder }: Props) {
  const t = useTranslations("common.actions");
  const ref = useRef<HTMLInputElement>(null);
  return (
    <TextField
      ref={ref}
      label={label}
      placeholder={placeholder}
      icon="search"
      enterKeyHint="search"
      autoComplete="off"
      value={value}
      onChange={(e) => onValueChange(e.target.value)}
      trailing={
        value && (
          <button
            type="button"
            aria-label={t("clear")}
            onClick={() => {
              onValueChange("");
              ref.current?.focus();
            }}
            className="hit-44 -mr-2.5 flex size-10 shrink-0 items-center justify-center rounded-sm text-text-secondary"
          >
            <Icon name="x-circle" />
          </button>
        )
      }
    />
  );
}
