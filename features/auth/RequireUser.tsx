"use client";

import { useQuery } from "@tanstack/react-query";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, type ReactNode } from "react";
import { usePathname } from "@/i18n/navigation";
import type { Me } from "@/shared/api/schemas";
import { loginHref } from "@/shared/layout/nav";
import { Button } from "@/shared/ui/Button";
import { ErrorState } from "@/shared/ui/Feedback";
import { Icon } from "@/shared/ui/icons";
import { meQuery } from "./api";
import { hardNavigate, withReturnUrl } from "./navigation";
import { useLogout } from "./useLogout";

/** ASSUMPTION: a user without a name hasn't finished registration (is_new is only sent at login). */
const needsRegistration = (me: Me) => !me.name.trim();

type Props = {
  /** The registration page itself is for users without a name. */
  registration?: boolean;
  children: (me: Me) => ReactNode;
};

/**
 * Shows its children only to a signed-in user that the backend confirmed (GET /me).
 * proxy.ts has already sent visitors without a cookie to login; this handles dead sessions.
 */
export function RequireUser({ registration, children }: Props) {
  const t = useTranslations("auth");
  const locale = useLocale();
  const pathname = usePathname();
  const { data: me, isError, isFetching, refetch } = useQuery(meQuery);
  const logout = useLogout();

  const target =
    me === undefined
      ? null
      : me === null
        ? "login"
        : !registration && needsRegistration(me)
          ? "register"
          : null;

  useEffect(() => {
    if (!target) return;
    const here = `${pathname}${window.location.search}`;
    hardNavigate(locale, target === "login" ? loginHref(here) : withReturnUrl("/auth/register", here));
  }, [target, locale, pathname]);

  if (isError && !me) {
    return (
      <main className="mx-auto flex min-h-dvh max-w-[520px] flex-col p-4">
        <ErrorState
          title={t("session.errorTitle")}
          text={t("session.errorText")}
          action={
            <Button icon="refresh-cw" loading={isFetching} onClick={() => refetch()}>
              {t("session.retry")}
            </Button>
          }
          link={
            <Button variant="ghost" loading={logout.isPending} onClick={() => logout.mutate()}>
              {t("session.logout")}
            </Button>
          }
        />
      </main>
    );
  }
  if (!me || target) return <PageLoading />;
  return children(me);
}

export function PageLoading() {
  const t = useTranslations("common");
  return (
    <main role="status" className="flex min-h-dvh items-center justify-center text-primary">
      <Icon name="loader" size={32} strokeWidth={2} className="motion-spin" />
      <span className="sr-only">{t("loading")}</span>
    </main>
  );
}
