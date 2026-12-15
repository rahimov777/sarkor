"use client";

import { useTranslations } from "next-intl";
import { RequireUser, useLogout, viewerOf } from "@/features/auth";
import { trustLevelOf } from "@/features/tasks/rules";
import { AppLayout } from "@/shared/layout/Layouts";
import { LanguageSwitch } from "@/shared/layout/LanguageSwitch";
import { AppBar } from "@/shared/layout/MobileBars";
import { PageContainer } from "@/shared/layout/PageParts";
import { formatPhone } from "@/shared/lib/format";
import { Button } from "@/shared/ui/Button";
import { cardClass } from "@/shared/ui/Cards";
import { Avatar } from "@/shared/ui/Display";
import { ListRow } from "@/shared/ui/ListRow";
import { TrustBadge } from "@/shared/ui/TrustBadge";

/** `/profile`: the Profile tab's menu. Only what exists: who I am, my lists, language, log out. */
export function ProfileScreen() {
  const t = useTranslations("common.nav");
  const tl = useTranslations("common.language");
  const logout = useLogout();
  return (
    <RequireUser>
      {(me) => {
        const viewer = viewerOf(me);
        return (
          <AppLayout
            viewer={viewer}
            active="profile"
            bar={<AppBar title={t("tabs.profile")} />}
            onLogout={() => logout.mutate()}
          >
            <PageContainer className="max-w-[640px]">
              <section className={cardClass} aria-label={t("menu.profile")}>
                <div className="flex items-center gap-3">
                  <Avatar name={viewer.name} size="XL" />
                  <div className="flex min-w-0 flex-1 flex-col items-start gap-1">
                    <h1 className="text-h2 font-semibold wrap-break-word">{viewer.name}</h1>
                    <span className="text-sm text-text-secondary tabular-nums">{formatPhone(me.phone)}</span>
                    <TrustBadge level={trustLevelOf(me.trust_level)} userName={viewer.name} hit="down" showVerifiedLevel />
                  </div>
                </div>
              </section>
              <nav aria-label={t("tabs.profile")} className="overflow-hidden rounded-md border border-border">
                {me.is_customer && <ListRow icon="clipboard-list" title={t("tabs.myTasks")} href="/my/tasks" />}
                {me.is_executor && <ListRow icon="briefcase" title={t("tabs.myJobs")} href="/my/jobs" />}
                {me.is_executor && (
                  <ListRow icon="user" title={t("menu.provider")} href="/onboarding/provider" />
                )}
                <ListRow icon="message-square" title={t("tabs.messages")} href="/messages" />
                <ListRow icon="briefcase" title={t("links.vacancies")} href="/vacancies" />
              </nav>
              <div className="flex items-center justify-between gap-3 rounded-md border border-border bg-surface px-4 py-2.5">
                <span className="text-[15px] font-semibold">{tl("label")}</span>
                <LanguageSwitch />
              </div>
              <Button
                variant="secondary"
                icon="log-out"
                className="self-start"
                loading={logout.isPending}
                onClick={() => logout.mutate()}
              >
                {t("menu.logout")}
              </Button>
            </PageContainer>
          </AppLayout>
        );
      }}
    </RequireUser>
  );
}
