import type { ComponentProps } from "react";
import { Link } from "@/i18n/navigation";
import { cn } from "@/shared/lib/cn";
import { CountBadge } from "./CountBadge";
import { Icon, type IconName } from "./icons";

type Shared = {
  icon: IconName;
  /** Required: the accessible name, including the count («Паёмҳо, 2 нав»). */
  label: string;
  count?: number;
};

const base =
  "relative inline-flex shrink-0 items-center justify-center rounded-md text-text-primary hover:bg-surface-alt";

function Content({ icon, count }: Pick<Shared, "icon" | "count">) {
  return (
    <>
      <Icon name={icon} size={24} />
      {count ? <CountBadge count={count} className="absolute top-1 right-0.5" /> : null}
    </>
  );
}

type IconButtonProps = Omit<ComponentProps<"button">, "children" | "aria-label"> &
  Shared & {
    /** 36px glyph box inside cards (board 07); the touch area stays 44x44. */
    compact?: boolean;
  };

/** Board 05: 44x44 hit area with a 24px glyph. */
export function IconButton({
  icon,
  label,
  count,
  compact,
  className,
  type = "button",
  ...rest
}: IconButtonProps) {
  return (
    <button
      type={type}
      aria-label={label}
      className={cn(
        base,
        "disabled:bg-transparent disabled:text-text-disabled",
        compact ? "hit-44 size-9" : "size-11",
        className,
      )}
      {...rest}
    >
      <Content icon={icon} count={count} />
    </button>
  );
}

/** The same control when it navigates. */
export function IconLink({ icon, label, count, href }: Shared & { href: string }) {
  return (
    <Link href={href} aria-label={label} className={cn(base, "size-11")}>
      <Content icon={icon} count={count} />
    </Link>
  );
}
