"use client";

import { useInfiniteQuery, useQuery } from "@tanstack/react-query";
import { useLocale, useTranslations } from "next-intl";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { RequireUser, useLogout, viewerOf } from "@/features/auth";
import { categoriesQuery, districtsQuery } from "@/features/onboarding/api";
import { usePathname, useRouter } from "@/i18n/navigation";
import type { AppLocale } from "@/i18n/routing";
import type { Task } from "@/shared/api/marketplace";
import { AppLayout } from "@/shared/layout/Layouts";
import { AppBar } from "@/shared/layout/MobileBars";
import { PageContainer } from "@/shared/layout/PageParts";
import { formatRelativeTime } from "@/shared/lib/format";
import { Button, ButtonLink } from "@/shared/ui/Button";
import { TaskCard, TaskCardFeedFooter } from "@/shared/ui/Cards";
import { FilterChip, RemovableChip } from "@/shared/ui/Display";
import { EmptyState, ErrorState, InlineError } from "@/shared/ui/Feedback";
import { Sheet } from "@/shared/ui/Sheet";
import { TaskCardSkeleton } from "@/shared/ui/Skeletons";
import { feedQuery, type FeedFilters } from "./api";
import { cardType, taskBudget, taskWhen } from "./view";

const TYPES = [
  { value: "urgent", key: "urgent" },
  { value: "one_off", key: "one_time" },
  { value: "delivery", key: "delivery" },
] as const;
const KEYS = ["type", "category", "district"] as const;

/** `/tasks` (M08 / D08). GET /tasks needs a session, so the guest variant can't be served (B9). */
export function FeedScreen() {
  const t = useTranslations("common");
  const logout = useLogout();
  return (
    <RequireUser>
      {(me) => {
        const viewer = viewerOf(me);
        return (
          <AppLayout
            viewer={viewer}
            active={viewer.mode === "provider" ? "findTasks" : "tasks"}
            bar={<AppBar title={t("nav.links.findTasks")} />}
            onLogout={() => logout.mutate()}
          >
            <Feed />
          </AppLayout>
        );
      }}
    </RequireUser>
  );
}

function useFilters() {
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const filters: FeedFilters = {};
  for (const key of KEYS) {
    const value = params.get(key);
    if (value && /^[\w-]{1,30}$/.test(value)) filters[key] = value;
  }
  const set = (next: FeedFilters) => {
    const query = new URLSearchParams();
    for (const key of KEYS) if (next[key]) query.set(key, next[key]);
    const qs = query.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  };
  return [filters, set] as const;
}

function Feed() {
  const t = useTranslations("tasks.feed");
  const tc = useTranslations("common");
  const locale = useLocale() as AppLocale;
  const [filters, setFilters] = useFilters();
  const [open, setOpen] = useState(false);
  // Each opening starts a fresh sheet from the current filters (a chip removed outside the
  // sheet must not come back). Bumped only on open, so closing keeps its animation.
  const [sheetKey, setSheetKey] = useState(0);
  const openFilters = () => {
    setSheetKey((k) => k + 1);
    setOpen(true);
  };
  const feed = useInfiniteQuery(feedQuery(locale, filters));
  const categories = useQuery(categoriesQuery(locale));
  const districts = useQuery(districtsQuery(locale));

  const active = KEYS.filter((k) => filters[k]);
  const label = (key: (typeof KEYS)[number], value: string) => {
    if (key === "type") {
      const type = TYPES.find((x) => x.value === value);
      return type ? tc(`taskType.${type.key}`) : value;
    }
    const list = key === "category" ? categories.data : districts.data;
    return list?.find((x) => String(x.id) === value)?.name ?? "…";
  };
  const tasks = feed.data?.pages.flatMap((p) => p.results) ?? [];

  return (
    <PageContainer className="max-w-[880px]">
      <div className="hidden items-center justify-between gap-3 lg:flex">
        <h1 className="text-h1-lg font-semibold">{t("title")}</h1>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <Button variant="secondary" size="S" icon="sliders-horizontal" onClick={openFilters}>
          {active.length ? t("filtersCount", { count: active.length }) : t("filters")}
        </Button>
        {active.map((key) => (
          <RemovableChip key={key} onRemove={() => setFilters({ ...filters, [key]: undefined })}>
            {label(key, filters[key]!)}
          </RemovableChip>
        ))}
      </div>

      {feed.isPending ? (
        <div role="status" aria-label={tc("loading")} className="flex flex-col gap-3">
          <TaskCardSkeleton />
          <TaskCardSkeleton />
          <TaskCardSkeleton />
        </div>
      ) : !feed.data ? (
        <ErrorState
          title={t("errorTitle")}
          text={t("errorText")}
          action={
            <Button icon="refresh-cw" loading={feed.isRefetching} onClick={() => feed.refetch()}>
              {t("retry")}
            </Button>
          }
        />
      ) : tasks.length === 0 ? (
        active.length ? (
          <EmptyState
            icon="search"
            title={t("noResultsTitle")}
            text={t("noResultsText")}
            action={
              <Button variant="secondary" onClick={() => setFilters({})}>
                {t("clearFilters")}
              </Button>
            }
          />
        ) : (
          <EmptyState
            icon="clipboard-list"
            title={t("emptyTitle")}
            text={t("emptyText")}
            action={<ButtonLink href="/tasks/new">{tc("nav.post")}</ButtonLink>}
          />
        )
      ) : (
        <>
          <ul className="grid gap-3 lg:grid-cols-2">
            {tasks.map((task) => (
              <li key={task.id} className="flex">
                <FeedCard task={task} locale={locale} />
              </li>
            ))}
          </ul>
          {feed.isFetchNextPageError && (
            <InlineError
              title={t("moreError")}
              text={t("errorText")}
              action={
                <Button variant="secondary" icon="refresh-cw" onClick={() => feed.fetchNextPage()}>
                  {t("retry")}
                </Button>
              }
            />
          )}
          {feed.hasNextPage && !feed.isFetchNextPageError && (
            <Button
              variant="secondary"
              className="self-center"
              loading={feed.isFetchingNextPage}
              onClick={() => feed.fetchNextPage()}
            >
              {t("loadMore")}
            </Button>
          )}
        </>
      )}

      <FilterSheet
        key={sheetKey}
        open={open}
        onOpenChange={setOpen}
        value={filters}
        onApply={(next) => {
          setFilters(next);
          setOpen(false);
        }}
        categories={categories.data ?? []}
        districts={districts.data ?? []}
      />
    </PageContainer>
  );
}

function FeedCard({ task, locale }: { task: Task; locale: AppLocale }) {
  const t = useTranslations("tasks.feed");
  const tc = useTranslations("common.time");
  const when = taskWhen(task, { asap: tc("asap"), today: t("today"), flexible: tc("flexible") });
  return (
    <TaskCard
      href={`/tasks/${task.id}`}
      type={cardType(task)}
      title={task.description}
      price={taskBudget(task)}
      location={task.district.name}
      when={when.text}
      flexible={when.flexible}
      posted={formatRelativeTime(task.created_at, locale)}
      footer={
        <TaskCardFeedFooter
          offers={task.responses_count}
          action={
            task.is_mine ? undefined : (
              <ButtonLink href={`/tasks/${task.id}`} size="S">
                {t("offer")}
              </ButtonLink>
            )
          }
        />
      }
    />
  );
}

type Option = { id: number; name: string };

function FilterSheet(p: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  value: FeedFilters;
  onApply: (next: FeedFilters) => void;
  categories: Option[];
  districts: Option[];
}) {
  const t = useTranslations("tasks.feed");
  const tc = useTranslations("common");
  const [draft, setDraft] = useState<FeedFilters>(p.value);
  const toggle = (key: keyof FeedFilters, value: string) =>
    setDraft((d) => ({ ...d, [key]: d[key] === value ? undefined : value }));

  const group = (key: keyof FeedFilters, title: string, options: { value: string; label: string }[]) => (
    <fieldset className="flex flex-col gap-2">
      <legend className="pb-2 text-sm font-semibold">{title}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map((o) => (
          <FilterChip key={o.value} selected={draft[key] === o.value} onClick={() => toggle(key, o.value)}>
            {o.label}
          </FilterChip>
        ))}
      </div>
    </fieldset>
  );

  return (
    <Sheet
      open={p.open}
      onOpenChange={p.onOpenChange}
      title={t("filters")}
      footer={
        <>
          <Button size="L" onClick={() => p.onApply(draft)}>
            {t("show")}
          </Button>
          <Button size="L" variant="ghost" onClick={() => setDraft({})}>
            {t("clear")}
          </Button>
        </>
      }
    >
      {group(
        "type",
        t("type"),
        TYPES.map((x) => ({ value: x.value, label: tc(`taskType.${x.key}`) })),
      )}
      {group(
        "category",
        t("category"),
        p.categories.map((c) => ({ value: String(c.id), label: c.name })),
      )}
      {group(
        "district",
        t("district"),
        p.districts.map((d) => ({ value: String(d.id), label: d.name })),
      )}
    </Sheet>
  );
}
