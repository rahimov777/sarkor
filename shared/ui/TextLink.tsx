import type { ComponentProps } from "react";
import { Link } from "@/i18n/navigation";
import { cn } from "@/shared/lib/cn";
import { Icon } from "./icons";

type Props = Omit<ComponentProps<typeof Link>, "className"> & {
  className?: string;
  /** Standalone: weight 600, 44px tall. Inline: underlined inside text (board 05). */
  standalone?: boolean;
  chevron?: boolean;
};

export function TextLink({ standalone, chevron, className, children, ...rest }: Props) {
  return (
    <Link
      className={cn(
        "rounded-[4px] text-primary-hover hover:text-primary-strong",
        standalone
          ? "inline-flex min-h-11 items-center gap-1 font-semibold"
          : "underline underline-offset-3",
        className,
      )}
      {...rest}
    >
      {children}
      {chevron && <Icon name="chevron-right" />}
    </Link>
  );
}
