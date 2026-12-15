"use client";

import { useId, useState, type ComponentProps, type ReactNode } from "react";
import { describe, FieldShell, fieldBoxClass, inputClass } from "./Field";
import { Icon, type IconName } from "./icons";

type Common = {
  label: ReactNode;
  labelNote?: ReactNode;
  helper?: ReactNode;
  error?: ReactNode;
  /** Shows «19/80». Needs maxLength. */
  showCounter?: boolean;
};

/** Tracks the length for uncontrolled inputs (React Hook Form) and controlled ones alike. */
function useLength(value: unknown, defaultValue: unknown) {
  const [length, setLength] = useState(String(defaultValue ?? "").length);
  return [value === undefined ? length : String(value).length, setLength] as const;
}

type TextFieldProps = Common &
  Omit<ComponentProps<"input">, "prefix"> & {
    icon?: IconName;
    prefix?: ReactNode;
    suffix?: ReactNode;
    trailing?: ReactNode;
  };

export function TextField({
  label,
  labelNote,
  helper,
  error,
  showCounter,
  icon,
  prefix,
  suffix,
  trailing,
  id,
  className,
  onChange,
  ...rest
}: TextFieldProps) {
  const auto = useId();
  const inputId = id ?? auto;
  const messageId = `${inputId}-msg`;
  const [length, setLength] = useLength(rest.value, rest.defaultValue);
  return (
    <FieldShell
      htmlFor={inputId}
      label={label}
      labelNote={labelNote}
      helper={helper}
      counter={showCounter && rest.maxLength ? `${length}/${rest.maxLength}` : undefined}
      error={error}
      disabled={rest.disabled}
      messageId={messageId}
      className={className}
    >
      <div className={fieldBoxClass({ error: !!error, disabled: rest.disabled })}>
        {icon && <Icon name={icon} className="text-text-secondary" />}
        {prefix}
        <input
          {...rest}
          id={inputId}
          data-focus-proxy=""
          {...describe(messageId, { error, helper })}
          onChange={(e) => {
            setLength(e.target.value.length);
            onChange?.(e);
          }}
          className={inputClass}
        />
        {suffix}
        {trailing}
      </div>
    </FieldShell>
  );
}

type TextareaProps = Common & ComponentProps<"textarea">;

/** Auto-grows with its content (field-sizing, with rows as the fallback). */
export function Textarea({
  label,
  labelNote,
  helper,
  error,
  showCounter,
  id,
  className,
  onChange,
  rows = 4,
  ...rest
}: TextareaProps) {
  const auto = useId();
  const inputId = id ?? auto;
  const messageId = `${inputId}-msg`;
  const [length, setLength] = useLength(rest.value, rest.defaultValue);
  return (
    <FieldShell
      htmlFor={inputId}
      label={label}
      labelNote={labelNote}
      helper={helper}
      counter={showCounter && rest.maxLength ? `${length}/${rest.maxLength}` : undefined}
      error={error}
      disabled={rest.disabled}
      messageId={messageId}
      className={className}
    >
      <div className={fieldBoxClass({ error: !!error, disabled: rest.disabled, multiline: true })}>
        <textarea
          {...rest}
          id={inputId}
          rows={rows}
          data-focus-proxy=""
          {...describe(messageId, { error, helper })}
          onChange={(e) => {
            setLength(e.target.value.length);
            onChange?.(e);
          }}
          // 112px box on board 06 = 86px of text + 24px padding + 2px border.
          className={`${inputClass} field-sizing-content min-h-[86px] resize-none`}
        />
      </div>
    </FieldShell>
  );
}
