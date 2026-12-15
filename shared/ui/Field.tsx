import type { ReactNode } from "react";
import { cn } from "@/shared/lib/cn";
import { Icon } from "./icons";

/** Inline error line: 16px alert-circle + 14px danger text (board 06). */
export function FieldError({ id, children }: { id?: string; children: ReactNode }) {
  return (
    <p id={id} role="alert" className="flex items-start gap-1.5 text-sm text-danger">
      <Icon name="alert-circle" size={16} className="mt-0.5" />
      <span className="min-w-0">{children}</span>
    </p>
  );
}

type FieldShellProps = {
  /** Id of the control the label points to. */
  htmlFor?: string;
  labelId?: string;
  label: ReactNode;
  /** Weight-400 note after the label, e.g. «· ихтиёрӣ, то 5». */
  labelNote?: ReactNode;
  helper?: ReactNode;
  counter?: string;
  error?: ReactNode;
  disabled?: boolean;
  messageId: string;
  className?: string;
  children: ReactNode;
};

/** Label above, control, then either the error or helper + counter. */
export function FieldShell(p: FieldShellProps) {
  const Label = p.htmlFor ? "label" : "span";
  return (
    <div className={cn("flex w-full min-w-0 flex-col gap-1.5", p.className)}>
      <Label
        {...(p.htmlFor ? { htmlFor: p.htmlFor } : {})}
        id={p.labelId}
        className={cn(
          "text-sm font-semibold",
          p.disabled ? "text-text-disabled" : "text-text-primary",
        )}
      >
        {p.label}
        {p.labelNote && <span className="font-normal text-text-secondary"> {p.labelNote}</span>}
      </Label>
      {p.children}
      {p.error ? (
        <FieldError id={p.messageId}>{p.error}</FieldError>
      ) : (
        (p.helper || p.counter) && (
          <div className="flex justify-between gap-3 text-sm text-text-secondary">
            <span id={p.messageId} className="min-w-0">
              {p.helper}
            </span>
            {p.counter && <span className="tabular-nums">{p.counter}</span>}
          </div>
        )
      )}
    </div>
  );
}

/**
 * Field box: min 48px, radius 8, 1px border-strong. Focus: 2px primary + 3px primary-subtle ring.
 * Error: 2px danger. The inset shadow draws the second pixel so nothing shifts on focus.
 */
export function fieldBoxClass(o: { error?: boolean; disabled?: boolean; multiline?: boolean }) {
  return cn(
    "flex w-full min-w-0 gap-2.5 rounded-sm border px-3.5 text-body",
    o.multiline ? "items-start py-3" : "min-h-12 items-center",
    o.disabled
      ? "border-border bg-surface-alt text-text-disabled"
      : cn(
          "bg-surface text-text-primary focus-within:border-primary focus-within:outline-2 focus-within:-outline-offset-2 focus-within:outline-primary focus-within:shadow-field",
          o.error
            ? "border-danger not-focus-within:outline-2 not-focus-within:-outline-offset-2 not-focus-within:outline-danger"
            : "border-border-strong",
        ),
  );
}

export const inputClass =
  "w-full min-w-0 flex-1 bg-transparent text-body text-inherit tabular-nums outline-none placeholder:text-text-secondary placeholder:opacity-100 disabled:text-text-disabled";

/** aria wiring shared by every field. */
export function describe(messageId: string, o: { error?: unknown; helper?: unknown }) {
  return {
    "aria-invalid": o.error ? true : undefined,
    "aria-describedby": o.error || o.helper ? messageId : undefined,
  };
}
