"use client";

import { useInfiniteQuery, useQuery } from "@tanstack/react-query";
import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";
import { RequireUser, useLogout, viewerOf } from "@/features/auth";
import { Link } from "@/i18n/navigation";
import type { AppLocale } from "@/i18n/routing";
import { AppLayout } from "@/shared/layout/Layouts";
import { AppBar } from "@/shared/layout/MobileBars";
import { PageContainer } from "@/shared/layout/PageParts";
import { formatRelativeTime } from "@/shared/lib/format";
import { Badge } from "@/shared/ui/Badge";
import { Button, ButtonLink } from "@/shared/ui/Button";
import { cardClass } from "@/shared/ui/Cards";
import { EmptyState, ErrorState, InlineError } from "@/shared/ui/Feedback";
import { SegmentedControl } from "@/shared/ui/SegmentedControl";
import { VacancyCardSkeleton } from "@/shared/ui/Skeletons";
import { myApplicationsQuery, myVacanciesQuery, templatesQuery } from "./api";
import { VacancyCard } from "./VacancyCard";

type Tab = "posted" | "applied";
const APP_TONE = { new: "info", invited: "success", rejected: "neutral" } as const;

/** `/vacancies/my`: GET /vacancies/my (posted) and GET /vacancies/applications/my (applied). */
export function MyVacanciesScreen() {
  const t = useTranslations("vacancies.my");
  const logout = useLogout();
  return (
    <RequireUser>
      {(me) => (
        <AppLayout
          viewer={viewerOf(me)}
          active="vacancies"
          bar={<AppBar title={t("title")} backHref="/vacancies" />}
          onLogout={() => logout.mutate()}
        >
          <Body />
        </AppLayout>
      )}
    </RequireUser>
  );
}

function Body() {
  const t = useTranslations("vacancies.my");
  const [tab, setTab] = useState<Tab>("posted");
  return (
    <PageContainer className="max-w-[880px]">
      <h1 className="hidden text-h1-lg font-semibold lg:block">{t("title")}</h1>
      <SegmentedControl<Tab>
        label={t("title")}
        value={tab}
        onValueChange={setTab}
        options={[
          { value: "posted", label: t("posted") },
          { value: "applied", label: t("applied") },
        ]}
      />
      {tab === "posted" ? <Posted /> : <Applied />}
    </PageContainer>
  );
}

function Loading() {
  const t = useTranslations("vacancies");
  return (
    <div role="status" aria-label={t("loading")} className="grid gap-3 lg:grid-cols-2">
      <VacancyCardSkeleton />
      <VacancyCardSkeleton />
    </div>
  );
}

function Posted() {
  const t = useTranslations("vacancies");
  const locale = useLocale() as AppLocale;
  const list = useQuery(myVacanciesQuery(locale));
  const templates = useQuery(templatesQuery(locale));
  if (list.isPending) return <Loading />;
  if (!list.data) {
    return (
      <ErrorState
        title={t("list.errorTitle")}
        text={t("list.errorText")}
        action={
          <Button icon="refresh-cw" loading={list.isRefetching} onClick={() => list.refetch()}>
            {t("list.retry")}
          </Button>
        }
      />
    );
  }
  if (!list.data.length) {
    return (
      <EmptyState
        icon="briefcase"
        title={t("my.postedEmptyTitle")}
        text={t("my.postedEmptyText")}
        action={<ButtonLink href="/vacancies/new">{t("post")}</ButtonLink>}
      />
    );
  }
  return (
    <ul className="grid gap-3 lg:grid-cols-2">
      {list.data.map((v) => (
        <li key={v.id} className="flex">
          <VacancyCard vacancy={v} templates={templates.data} own />
        </li>
      ))}
    </ul>
  );
}

function Applied() {
  const t = useTranslations("vacancies");
  const locale = useLocale() as AppLocale;
  const list = useInfiniteQuery(myApplicationsQuery());
  const items = list.data?.pages.flatMap((p) => p.results) ?? [];
  if (list.isPending) return <Loading />;
  if (!list.data) {
    return (
      <ErrorState
        title={t("list.errorTitle")}
        text={t("list.errorText")}
        action={
          <Button icon="refresh-cw" loading={list.isRefetching} onClick={() => list.refetch()}>
            {t("list.retry")}
          </Button>
        }
      />
    );
  }
  if (!items.length) {
    return (
      <EmptyState
        icon="search"
        title={t("my.appliedEmptyTitle")}
        text={t("my.appliedEmptyText")}
        action={<ButtonLink href="/vacancies">{t("my.toList")}</ButtonLink>}
      />
    );
  }
  return (
    <>
      <ul className="grid gap-3 lg:grid-cols-2">
        {items.map((a) => (
          <li key={a.id} className="flex">
            <Link href={`/vacancies/${a.vacancy}`} className={`${cardClass} focus-ring hover:border-border-strong`}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <Badge tone={APP_TONE[a.status]}>{t(`appStatus.${a.status}`)}</Badge>
                <time dateTime={a.created_at} className="text-xs text-text-secondary">
                  {formatRelativeTime(a.created_at, locale)}
                </time>
              </div>
              <h2 className="line-clamp-2 text-h3 font-semibold wrap-break-word">
                {a.vacancy_title.trim() || t("untitled")}
              </h2>
              {a.cover_text?.trim() && (
                <p className="line-clamp-2 text-sm wrap-break-word text-text-secondary">{a.cover_text}</p>
              )}
            </Link>
          </li>
        ))}
      </ul>
      {list.isFetchNextPageError && (
        <InlineError
          title={t("list.moreError")}
          text={t("list.errorText")}
          action={
            <Button variant="secondary" icon="refresh-cw" onClick={() => list.fetchNextPage()}>
              {t("list.retry")}
            </Button>
          }
        />
      )}
      {list.hasNextPage && !list.isFetchNextPageError && (
        <Button variant="secondary" className="self-center" loading={list.isFetchingNextPage} onClick={() => list.fetchNextPage()}>
          {t("list.loadMore")}
        </Button>
      )}
    </>
  );
}
