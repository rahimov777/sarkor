import { useTranslations } from "next-intl";
import type { ReactNode } from "react";
import { Link } from "@/i18n/navigation";
import { Avatar } from "@/shared/ui/Display";
import { ButtonLink } from "@/shared/ui/Button";
import { ProgressBar, StepLabel } from "@/shared/ui/Feedback";
import { IconButton, IconLink } from "@/shared/ui/IconButton";
import { Logo } from "@/shared/ui/Logo";
import { LanguageSwitch } from "./LanguageSwitch";
import { loginHref, PROFILE_MENU_PATH, type Viewer } from "./nav";

/* Mobile top bars: PublicHeader (L1), AppBar (L2), FocusTopBar (L3). All are hidden from lg. */

/** Bell with the unread count; on top-level screens (§5.2) and in the desktop header. */
export function NotificationsLink({ count }: { count: number }) {
  const t = useTranslations("common.nav");
  return (
    <IconLink
      href="/notifications"
      icon="bell"
      label={count ? t("notificationsUnread", { count }) : t("notifications")}
      count={count}
    />
  );
}

type PublicHeaderProps = {
  viewer: Viewer;
  /** Path without the locale, to come back to after login. */
  returnUrl?: string;
};

export function PublicHeader({ viewer, returnUrl }: PublicHeaderProps) {
  const t = useTranslations("common.nav");
  return (
    <header className="border-b border-border bg-surface pt-[env(safe-area-inset-top)] lg:hidden">
      <div className="flex h-[59px] items-center gap-2 pr-3 pl-4">
        <div className="flex min-w-0 flex-1">
          <Link href="/" aria-label={t("homeLink")} className="hit-44 rounded-[4px]">
            {/* Below 360px only the symbol fits next to the Tajik login button. */}
            <Logo size={24} wordmarkClassName="text-[17px] max-[359px]:sr-only" />
          </Link>
        </div>
        <LanguageSwitch />
        {viewer.kind === "guest" ? (
          <ButtonLink href={loginHref(returnUrl)} variant="secondary">
            {t("login")}
          </ButtonLink>
        ) : (
          <Link
            href={PROFILE_MENU_PATH}
            aria-label={t("tabs.profile")}
            className="hit-44 rounded-full"
          >
            <Avatar name={viewer.name} src={viewer.avatar} tint={viewer.tint} size="M" />
          </Link>
        )}
      </div>
    </header>
  );
}

type AppBarProps = {
  title: string;
  subtitle?: string;
  /** Where the back arrow goes. Leave out on top-level screens only. */
  backHref?: string;
  /** ⋮ menu; NotificationsLink on top-level screens. */
  actions?: ReactNode;
};

/** Sticky, so the back button is always reachable in the installed app (no browser back). */
export function AppBar({ title, subtitle, backHref, actions }: AppBarProps) {
  const t = useTranslations("common.actions");
  return (
    <header className="sticky top-0 z-20 border-b border-border bg-surface pt-[env(safe-area-inset-top)] lg:hidden">
      <div className="flex min-h-[55px] items-center gap-1 px-1 py-1.5">
        {backHref ? (
          <IconLink href={backHref} icon="arrow-left" label={t("back")} />
        ) : (
          <span className="w-1 shrink-0" />
        )}
        <div className={`flex min-w-0 flex-1 flex-col ${backHref ? "" : "pl-1"}`}>
          <h1 className="truncate text-appbar font-semibold">{title}</h1>
          {subtitle && (
            <span className="truncate text-[13px] leading-4 text-text-secondary">{subtitle}</span>
          )}
        </div>
        {actions}
      </div>
    </header>
  );
}

type FocusTopBarProps = {
  step?: number;
  total?: number;
  /** Instead of the steps. */
  title?: string;
  onClose: () => void;
  onBack?: () => void;
  /** Both buttons off while work must not be interrupted. */
  disabled?: boolean;
};

/** ✕ on the first step, ← on later ones. */
export function FocusTopBar({ step, total, title, onClose, onBack, disabled }: FocusTopBarProps) {
  const t = useTranslations("common.actions");
  return (
    <header className="sticky top-0 z-20 flex flex-col gap-2 border-b border-border bg-surface px-1 pt-[calc(6px+env(safe-area-inset-top))] pb-3 lg:hidden">
      <div className="flex items-center gap-1">
        {onBack ? (
          <IconButton icon="arrow-left" label={t("back")} disabled={disabled} onClick={onBack} />
        ) : (
          <IconButton icon="x" label={t("close")} disabled={disabled} onClick={onClose} />
        )}
        {step && total ? (
          <>
            <span className="flex-1 text-center">
              <StepLabel step={step} total={total} />
            </span>
            <span className="w-11 shrink-0" />
          </>
        ) : (
          <span className="truncate text-appbar font-semibold">{title}</span>
        )}
      </div>
      {step && total && (
        <div className="mx-3">
          <ProgressBar step={step} total={total} />
        </div>
      )}
    </header>
  );
}
