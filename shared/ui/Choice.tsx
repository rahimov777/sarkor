import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/shared/lib/cn";
import { Icon, type IconName, type IconSize } from "./icons";

/*
 * Checkbox, Radio, Switch, RadioCard and CheckRow (board 06; RadioCard and CheckRow as drawn on
 * M04-Create-type and M03-Onboarding-1). The native input is visually hidden but real, so the
 * keyboard, forms and screen readers work. The label is the touch target.
 */
type NativeProps = Omit<ComponentProps<"input">, "type" | "className" | "children">;

const hidden = { "data-focus-proxy": "", className: "peer sr-only" } as const;

function CheckMark() {
  return (
    <span
      aria-hidden="true"
      className="flex size-[22px] shrink-0 items-center justify-center rounded-[6px] border-2 border-border-strong bg-surface text-transparent peer-checked:border-primary peer-checked:bg-primary peer-checked:text-on-primary peer-disabled:border-border peer-disabled:bg-surface-alt"
    >
      <Icon name="check" size={16} strokeWidth={3} />
    </span>
  );
}

function RadioMark() {
  return (
    <span
      aria-hidden="true"
      className="flex size-[22px] shrink-0 items-center justify-center rounded-full border-2 border-border-strong text-transparent peer-checked:border-primary peer-checked:text-primary peer-disabled:border-border"
    >
      <span className="size-2.5 rounded-full bg-current" />
    </span>
  );
}

const rowClass =
  "focus-ring-within relative flex min-h-11 cursor-pointer items-center gap-3 rounded-sm text-body has-disabled:cursor-default has-disabled:text-text-disabled";

export function Checkbox({ children, ...rest }: NativeProps & { children: ReactNode }) {
  return (
    <label className={rowClass}>
      <input {...hidden} type="checkbox" {...rest} />
      <CheckMark />
      <span className="min-w-0">{children}</span>
    </label>
  );
}

export function Radio({ children, ...rest }: NativeProps & { children: ReactNode }) {
  return (
    <label className={rowClass}>
      <input {...hidden} type="radio" {...rest} />
      <RadioMark />
      <span className="min-w-0">{children}</span>
    </label>
  );
}

/** 44x26 track, 20px thumb. */
export function Switch({ children, ...rest }: NativeProps & { children: ReactNode }) {
  return (
    <label className={rowClass}>
      <input {...hidden} type="checkbox" role="switch" {...rest} />
      <span
        aria-hidden="true"
        className="flex h-[26px] w-11 shrink-0 rounded-full bg-border-strong p-[3px] peer-checked:bg-primary peer-disabled:bg-border peer-checked:[&>span]:translate-x-[18px]"
      >
        <span className="size-5 rounded-full bg-surface transition-transform duration-150" />
      </span>
      <span className="min-w-0">{children}</span>
    </label>
  );
}

type RadioCardProps = NativeProps & {
  title: ReactNode;
  description?: ReactNode;
  icon?: IconName;
};

/** Selected: 2px primary on primary-subtle. The outline draws the second pixel so nothing shifts. */
export function RadioCard({ title, description, icon, ...rest }: RadioCardProps) {
  return (
    <label className="focus-ring-within group relative flex cursor-pointer items-center gap-3 rounded-md border border-border-strong bg-surface px-3.5 py-3 has-checked:border-primary has-checked:bg-primary-subtle has-checked:inset-ring has-checked:inset-ring-primary has-disabled:cursor-default">
      {icon && (
        <span className="flex size-10 shrink-0 items-center justify-center rounded-[10px] bg-surface-alt text-text-secondary group-has-checked:bg-primary-subtle group-has-checked:text-primary-strong">
          <Icon name={icon} size={22} />
        </span>
      )}
      <span className="flex min-w-0 flex-1 flex-col">
        <b className="text-body font-semibold">{title}</b>
        {description && <span className="text-sm text-text-secondary">{description}</span>}
      </span>
      <input {...hidden} type="radio" {...rest} />
      <RadioMark />
    </label>
  );
}

type CheckRowProps = NativeProps & {
  label: ReactNode;
  description?: ReactNode;
  icon?: IconName;
  iconSize?: IconSize;
  /** Single-choice lists use a radio mark instead of a tick. */
  kind?: "checkbox" | "radio";
};

/** 52px row: icon, label, mark on the right, divider below. */
export function CheckRow({
  label,
  description,
  icon,
  iconSize = 22,
  kind = "checkbox",
  ...rest
}: CheckRowProps) {
  return (
    <label
      className={cn(
        "focus-ring-within relative flex min-h-13 cursor-pointer items-center gap-3 border-b border-divider py-1",
      )}
    >
      {icon && <Icon name={icon} size={iconSize} className="text-text-secondary" />}
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="text-body">{label}</span>
        {description && <span className="text-caption text-text-secondary">{description}</span>}
      </span>
      <input {...hidden} type={kind} {...rest} />
      {kind === "checkbox" ? <CheckMark /> : <RadioMark />}
    </label>
  );
}
