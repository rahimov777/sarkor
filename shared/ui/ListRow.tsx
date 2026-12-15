import type { ReactNode } from "react";
import { Link } from "@/i18n/navigation";
import { cn } from "@/shared/lib/cn";
import { Icon, type IconName } from "./icons";

type Props = {
  icon?: IconName;
  title: ReactNode;
  text?: ReactNode;
  /** Right-aligned, e.g. a count or a date. */
  meta?: ReactNode;
  /** Standalone bordered card (M04-Create-type); otherwise a row with a divider. */
  card?: boolean;
} & ({ href: string; onClick?: never } | { href?: never; onClick: () => void });

/** Icon, text, meta, chevron (M04-Create-type «Ищете сотрудника?»). */
export function ListRow({ icon, title, text, meta, card, href, onClick }: Props) {
  const className = cn(
    "flex min-h-13 w-full min-w-0 items-center gap-3 bg-surface text-left text-text-primary",
    card
      ? "rounded-md border border-border p-3.5"
      : "focus-ring-inset border-b border-divider px-4 py-2.5",
  );
  const body = (
    <>
      {icon && <Icon name={icon} size={22} className="text-text-secondary" />}
      <span className="flex min-w-0 flex-1 flex-col">
        <b className="text-[15px] leading-6 font-semibold wrap-break-word">{title}</b>
        {text && <span className="text-sm text-text-secondary wrap-break-word">{text}</span>}
      </span>
      {meta && <span className="shrink-0 text-sm text-text-secondary tabular-nums">{meta}</span>}
      <Icon name="chevron-right" className="text-text-secondary" />
    </>
  );
  return href !== undefined ? (
    <Link href={href} className={className}>
      {body}
    </Link>
  ) : (
    <button type="button" onClick={onClick} className={className}>
      {body}
    </button>
  );
}
