"use client";

import { useTranslations } from "next-intl";
import { Link, useRouter } from "@/i18n/navigation";
import { cn } from "@/shared/lib/cn";
import { ButtonLink } from "@/shared/ui/Button";
import { Avatar } from "@/shared/ui/Display";
import { IconLink } from "@/shared/ui/IconButton";
import { Icon } from "@/shared/ui/icons";
import { Logo } from "@/shared/ui/Logo";
import { Menu, type MenuItem } from "@/shared/ui/Menu";
import { LanguageSwitch } from "./LanguageSwitch";
import { NotificationsLink } from "./MobileBars";
import { HEADER_LINKS, loginHref, PROFILE_MENU_PATH, type NavKey, type Viewer } from "./nav";

export type ViewerActions = { onSwitchMode?: () => void; onLogout?: () => void };

type Props = ViewerActions & { viewer: Viewer; active?: NavKey; returnUrl?: string };

/** From lg. Three states: guest, customer, provider (D05, D08). */
export function DesktopHeader({ viewer, active, returnUrl, onSwitchMode, onLogout }: Props) {
  const t = useTranslations("common.nav");
  const state = viewer.kind === "guest" ? "guest" : viewer.mode;
  return (
    <header className="hidden border-b border-border bg-surface lg:block">
      <div className="mx-auto flex max-w-[1200px] flex-wrap items-center gap-x-6 gap-y-2 px-8 py-2.5">
        <Link href="/" aria-label={t("homeLink")} className="hit-44 rounded-[4px]">
          <Logo size={28} wordmarkClassName="text-[20px]" />
        </Link>
        <nav aria-label={t("mainLabel")} className="flex flex-1 flex-wrap gap-1">
          {HEADER_LINKS[state].map(({ key, href }) => (
            <Link
              key={key}
              href={href}
              aria-current={key === active ? "page" : undefined}
              className={cn(
                "inline-flex min-h-11 items-center rounded-[10px] px-3 text-[15px] font-semibold",
                key === active ? "bg-primary-subtle text-primary-strong" : "text-text-primary",
              )}
            >
              {t(`links.${key}`)}
            </Link>
          ))}
        </nav>
        <div className="flex flex-wrap items-center gap-2">
          {state !== "provider" && (
            <ButtonLink href="/tasks/new" icon="plus">
              {t("post")}
            </ButtonLink>
          )}
          {viewer.kind === "user" && (
            <>
              <IconLink
                href="/messages"
                icon="message-square"
                label={
                  viewer.unreadMessages
                    ? t("messagesUnread", { count: viewer.unreadMessages })
                    : t("tabs.messages")
                }
                count={viewer.unreadMessages}
              />
              <NotificationsLink count={viewer.unreadNotifications} />
            </>
          )}
          <LanguageSwitch />
          {viewer.kind === "guest" ? (
            <ButtonLink href={loginHref(returnUrl)} variant="secondary">
              {t("login")}
            </ButtonLink>
          ) : (
            <AvatarMenu viewer={viewer} onSwitchMode={onSwitchMode} onLogout={onLogout} />
          )}
        </div>
      </div>
    </header>
  );
}

/** Items follow design requirements §5.1. Wallet is conditional (out); the language switch is next to it. */
function AvatarMenu({
  viewer,
  onSwitchMode,
  onLogout,
}: ViewerActions & { viewer: Extract<Viewer, { kind: "user" }> }) {
  const t = useTranslations("common.nav");
  const router = useRouter();
  const go = (href: string) => () => router.push(href);
  const items: MenuItem[] = [
    { label: t("menu.dashboard"), icon: "home", onSelect: go("/dashboard") },
    { label: t("menu.profile"), icon: "user", onSelect: go(PROFILE_MENU_PATH) },
    // Settings and help come back with their pages (not built yet): no menu item leads nowhere.
  ];
  if (onSwitchMode) {
    items.splice(3, 0, {
      label: t(viewer.mode === "customer" ? "menu.toProvider" : "menu.toCustomer"),
      icon: "refresh-cw",
      onSelect: onSwitchMode,
    });
  }
  if (onLogout) items.push({ label: t("menu.logout"), icon: "log-out", onSelect: onLogout });
  return (
    <Menu
      items={items}
      trigger={
        <button
          type="button"
          aria-label={t("menu.label")}
          className="flex items-center gap-1.5 rounded-md p-1"
        >
          <Avatar name={viewer.name} src={viewer.avatar} tint={viewer.tint} size="header" />
          <Icon name="chevron-down" size={16} className="text-text-secondary" />
        </button>
      }
    />
  );
}
