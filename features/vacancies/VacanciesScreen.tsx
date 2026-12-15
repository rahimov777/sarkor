"use client";

import { useInfiniteQuery, useQuery } from "@tanstack/react-query";
import { useLocale, useTranslations } from "next-intl";
import { useSearchParams } from "next/navigation";
import type { ReactNode } from "react";
import { RequireUser, useLogout, viewerOf } from "@/features/auth";
import { districtsQuery } from "@/features/onboarding/api";
import { usePathname, useRouter } from "@/i18n/navigation";
import type { AppLocale } from "@/i18n/routing";
import { AppLayout } from "@/shared/layout/Layouts";
import { AppBar } from "@/shared/layout/MobileBars";
import { PageContainer } from "@/shared/layout/PageParts";
import { Button, ButtonLink } from "@/shared/ui/Button";
import { FilterChip } from "@/shared/ui/Display";
import { EmptyState, ErrorState, InlineError } from "@/shared/ui/Feedback";
import { VacancyCardSkeleton } from "@/shared/ui/Skeletons";
import { FILTER_KEYS, templatesQuery, vacanciesQuery, type VacancyFilters } from "./api";
import { VacancyCard } from "./VacancyCard";
import { SCHEDULES } from "./view";

/** `/vacancies`: GET /vacancies with the documented filters (schedule, district, template). */
export function VacanciesScreen() {
  const t = useTranslations("vacancies");
  const logout = useLogout();
  return (
    <RequireUser>
      {(me) => (
        <AppLayout
          viewer={viewerOf(me)}
          active="vacancies"
          bar={<AppBar title={t("title")} backHref="/dashboard" />}
          onLogout={() => logout.mutate()}
        >
          <List />
        </AppLayout>
      )}
    </RequireUser>
  );
}

function useFilters() {
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const filters: VacancyFilters = {};
  for (const key of FILTER_KEYS) {
    const value = params.get(key);
    if (value && /^[\w-]{1,30}$/.test(value)) filters[key] = value;
  }
  const set = (next: VacancyFilters) => {
    const query = new URLSearchParams();
    for (const key of FILTER_KEYS) if (next[key]) query.set(key, next[key]);
    const qs = query.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  };
  return [filters, set] as const;
}

function ChipRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div role="group" aria-label={label} className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 lg:mx-0 lg:flex-wrap lg:px-0">
      {children}
    </div>
  );
}

function List() {
  const t = useTranslations("vacancies");
  const locale = useLocale() as AppLocale;
  const [filters, setFilters] = useFilters();
  const list = useInfiniteQuery(vacanciesQuery(locale, filters));
  const templates = useQuery(templatesQuery(locale));
  const districts = useQuery(districtsQuery(locale));
  const items = list.data?.pages.flatMap((p) => p.results) ?? [];
  const filtered = FILTER_KEYS.some((k) => filters[k]);
  const pick = (key: keyof VacancyFilters, value: string) =>
    setFilters({ ...filters, [key]: filters[key] === value ? undefined : value });

  let body;
  if (list.isPending) {
    body = (
      <div role="status" aria-label={t("loading")} className="grid gap-3 lg:grid-cols-2">
        <VacancyCardSkeleton />
        <VacancyCardSkeleton />
      </div>
    );
  } else if (!list.data) {
    body = (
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
  } else if (items.length === 0) {
    body = filtered ? (
      <EmptyState
        icon="search"
        title={t("list.noResultsTitle")}
        text={t("list.noResultsText")}
        action={
          <Button variant="secondary" onClick={() => setFilters({})}>
            {t("list.clearFilters")}
          </Button>
        }
      />
    ) : (
      <EmptyState
        icon="briefcase"
        title={t("list.emptyTitle")}
        text={t("list.emptyText")}
        action={<ButtonLink href="/vacancies/new">{t("post")}</ButtonLink>}
      />
    );
  } else {
    body = (
      <>
        <ul className="grid gap-3 lg:grid-cols-2">
          {items.map((v) => (
            <li key={v.id} className="flex">
              <VacancyCard vacancy={v} templates={templates.data} />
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
          <Button
            variant="secondary"
            className="self-center"
            loading={list.isFetchingNextPage}
            onClick={() => list.fetchNextPage()}
          >
            {t("list.loadMore")}
          </Button>
        )}
      </>
    );
  }

  return (
    <PageContainer className="max-w-[880px]">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="hidden text-h1-lg font-semibold lg:block">{t("title")}</h1>
        <div className="flex w-full flex-col gap-2 sm:flex-row lg:w-auto">
          <ButtonLink href="/vacancies/new" icon="plus" className="sm:flex-1 lg:flex-none">
            {t("post")}
          </ButtonLink>
          <ButtonLink href="/vacancies/my" variant="secondary" icon="briefcase" className="sm:flex-1 lg:flex-none">
            {t("mine")}
          </ButtonLink>
        </div>
      </div>

      <div className="flex flex-col gap-2">
        <ChipRow label={t("list.filterSchedule")}>
          {SCHEDULES.map((s) => (
            <FilterChip key={s} selected={filters.schedule === s} onClick={() => pick("schedule", s)}>
              <span className="whitespace-nowrap">{t(`scheduleOptions.${s}`)}</span>
            </FilterChip>
          ))}
        </ChipRow>
        {!!districts.data?.length && (
          <ChipRow label={t("list.filterDistrict")}>
            {districts.data.map((d) => (
              <FilterChip
                key={d.id}
                selected={filters.district === String(d.id)}
                onClick={() => pick("district", String(d.id))}
              >
                <span className="whitespace-nowrap">{d.name}</span>
              </FilterChip>
            ))}
          </ChipRow>
        )}
        {!!templates.data?.length && (
          <ChipRow label={t("list.filterTemplate")}>
            {templates.data.map((tpl) => (
              <FilterChip
                key={tpl.id}
                selected={filters.template === String(tpl.id)}
                onClick={() => pick("template", String(tpl.id))}
              >
                <span className="whitespace-nowrap">{tpl.name}</span>
              </FilterChip>
            ))}
          </ChipRow>
        )}
        {filtered && (
          <Button variant="ghost" size="S" className="self-start" onClick={() => setFilters({})}>
            {t("list.clearFilters")}
          </Button>
        )}
      </div>
      {body}
    </PageContainer>
  );
}
