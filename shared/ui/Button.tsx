import type { ComponentProps, ReactNode } from "react";
import { Link } from "@/i18n/navigation";
import { cn } from "@/shared/lib/cn";
import { Icon, type IconName } from "./icons";

/** Board 05. Labels wrap and are never fixed-width (Tajik runs ~30% longer). */
export type ButtonVariant = "primary" | "secondary" | "ghost" | "danger";
/** S 40px is only the feed card's "Пешниҳод" (M08-Feed-provider). M 44px inline, L 52px sticky bars. */
export type ButtonSize = "S" | "M" | "L";

const base =
  "inline-flex max-w-full items-center justify-center gap-2 rounded-md border text-center text-button font-semibold";

const sizes: Record<ButtonSize, string> = {
  S: "hit-44 min-h-10 px-3.5 py-2",
  M: "min-h-11 px-4 py-2.5",
  L: "min-h-13 px-5 py-2.5",
};

const enabled: Record<ButtonVariant, string> = {
  primary:
    "border-transparent bg-primary text-on-primary hover:bg-primary-hover active:bg-primary-strong",
  secondary:
    "border-border-strong bg-surface text-text-primary hover:bg-surface-alt active:bg-divider",
  ghost:
    "border-transparent bg-transparent text-primary-hover hover:bg-primary-subtle active:bg-primary-pressed-subtle",
  danger:
    "border-transparent bg-danger text-on-primary hover:bg-danger-strong active:bg-danger-pressed",
};

/** Loading keeps the variant's own colours (board 05), unlike disabled. */
const loadingStyle: Record<ButtonVariant, string> = {
  primary: "border-transparent bg-primary text-on-primary",
  secondary: "border-border-strong bg-surface text-text-primary",
  ghost: "border-transparent bg-transparent text-primary-hover",
  danger: "border-transparent bg-danger text-on-primary",
};

type StyleOptions = {
  variant?: ButtonVariant;
  size?: ButtonSize;
  fullWidth?: boolean;
  className?: string;
};

function buttonClass(
  { variant = "primary", size = "M", fullWidth, className }: StyleOptions,
  state: "enabled" | "disabled" | "loading" = "enabled",
) {
  return cn(
    base,
    sizes[size],
    fullWidth && "w-full",
    state === "enabled" && enabled[variant],
    state === "loading" && loadingStyle[variant],
    state === "disabled" &&
      (variant === "ghost"
        ? "border-transparent bg-transparent text-text-disabled"
        : "border-transparent bg-surface-alt text-text-disabled"),
    className,
  );
}

type ButtonProps = ComponentProps<"button"> &
  StyleOptions & {
    icon?: IconName;
    loading?: boolean;
    /** Label while loading, e.g. «Фиристода истодааст…». Falls back to the normal label. */
    loadingLabel?: ReactNode;
  };

export function Button({
  variant,
  size,
  fullWidth,
  className,
  icon,
  loading,
  loadingLabel,
  disabled,
  children,
  type = "button",
  ...rest
}: ButtonProps) {
  const state = loading ? "loading" : disabled ? "disabled" : "enabled";
  return (
    <button
      type={type}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={buttonClass({ variant, size, fullWidth, className }, state)}
      {...rest}
    >
      {loading ? (
        <Icon name="loader" strokeWidth={2} className="motion-spin" />
      ) : (
        icon && <Icon name={icon} />
      )}
      <span className="min-w-0 wrap-break-word">{loading ? (loadingLabel ?? children) : children}</span>
    </button>
  );
}

type ButtonLinkProps = Omit<ComponentProps<typeof Link>, "className"> &
  StyleOptions & { icon?: IconName };

/** A link drawn as a button. */
export function ButtonLink({
  variant,
  size,
  fullWidth,
  className,
  icon,
  children,
  ...rest
}: ButtonLinkProps) {
  return (
    <Link className={buttonClass({ variant, size, fullWidth, className })} {...rest}>
      {icon && <Icon name={icon} />}
      <span className="min-w-0 wrap-break-word">{children}</span>
    </Link>
  );
}
