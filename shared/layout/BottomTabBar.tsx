import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { cn } from "@/shared/lib/cn";
import { CountBadge } from "@/shared/ui/CountBadge";
import { Icon } from "@/shared/ui/icons";
import { TABS, type Mode, type NavKey } from "./nav";

type Props = { mode: Mode; active?: NavKey; unreadMessages: number };

/** 64px, labels always visible (12px, truncated). Hidden from lg, where the header takes over. */
export function BottomTabBar({ mode, active, unreadMessages }: Props) {
  const t = useTranslations("common.nav");
  return (
    <nav
      aria-label={t("tabBarLabel")}
      className="border-t border-border bg-surface pb-[env(safe-area-inset-bottom)] lg:hidden"
    >
      <ul className="flex h-[63px]">
        {TABS[mode].map(({ key, href, icon }) => {
          const current = key === active;
          const unread = key === "messages" ? unreadMessages : 0;
          const post = key === "post";
          return (
            <li key={key} className="flex min-w-0 flex-1">
              <Link
                href={href}
                aria-current={current ? "page" : undefined}
                aria-label={unread ? t("messagesUnread", { count: unread }) : undefined}
                className={cn(
                  "focus-ring-inset flex w-full min-w-0 flex-col items-center",
                  post ? "gap-0.5 pt-1" : "gap-1 px-0.5 pt-2 pb-1.5",
                  post || current ? "text-primary-hover" : "text-text-secondary",
                )}
              >
                {post ? (
                  <span className="flex h-8 w-11 items-center justify-center rounded-md bg-primary text-on-primary">
                    <Icon name={icon} size={22} strokeWidth={2.25} />
                  </span>
                ) : (
                  <span className="relative">
                    <Icon name={icon} size={24} strokeWidth={current ? 2 : 1.75} />
                    {unread > 0 && (
                      <CountBadge count={unread} className="absolute -top-1.5 -right-3" />
                    )}
                  </span>
                )}
                <span className="max-w-full truncate text-xs font-semibold">
                  {t(`tabs.${key as "home"}`)}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
