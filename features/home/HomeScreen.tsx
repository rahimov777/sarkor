"use client";

import { useQuery } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { meQuery, useLogout, viewerOf } from "@/features/auth";
import { PublicLayout } from "@/shared/layout/Layouts";
import { PageContainer } from "@/shared/layout/PageParts";
import { ButtonLink } from "@/shared/ui/Button";

/**
 * Minimal landing page. The full home (plan §6.1) has no approved board yet and needs public
 * lists that the API doesn't offer to guests, so only the hero is here.
 */
export function HomeScreen({ hasSession }: { hasSession: boolean }) {
  const t = useTranslations("common.home");
  const { data: me } = useQuery({ ...meQuery, enabled: hasSession });
  const logout = useLogout();
  return (
    <PublicLayout
      viewer={me ? viewerOf(me) : { kind: "guest" }}
      active="home"
      onLogout={() => logout.mutate()}
    >
      <PageContainer className="flex-1 justify-center">
        <div className="flex max-w-[640px] flex-col items-start gap-4 py-8">
          <h1 className="text-display font-semibold lg:text-display-lg">{t("title")}</h1>
          <p className="text-body text-text-secondary">{t("text")}</p>
          {me ? (
            <ButtonLink href="/dashboard" size="L">
              {t("dashboard")}
            </ButtonLink>
          ) : (
            <ButtonLink href="/auth/login" size="L">
              {t("login")}
            </ButtonLink>
          )}
        </div>
      </PageContainer>
    </PublicLayout>
  );
}
