"use client";

import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useLocale, useTranslations } from "next-intl";
import { useRef, useState } from "react";
import { RequireUser, useLogout, viewerOf } from "@/features/auth";
import type { AppLocale } from "@/i18n/routing";
import { ApiError } from "@/shared/api/error";
import { toAmount, type Application, type Vacancy } from "@/shared/api/marketplace";
import { AppLayout } from "@/shared/layout/Layouts";
import { AppBar } from "@/shared/layout/MobileBars";
import { PageContainer } from "@/shared/layout/PageParts";
import { formatDate, formatRelativeTime } from "@/shared/lib/format";
import { Badge } from "@/shared/ui/Badge";
import { Button, ButtonLink } from "@/shared/ui/Button";
import { cardClass } from "@/shared/ui/Cards";
import { KeyValueRow, Price } from "@/shared/ui/Display";
import { Banner, EmptyState, ErrorState, InlineError } from "@/shared/ui/Feedback";
import { ListRowsSkeleton, VacancyCardSkeleton } from "@/shared/ui/Skeletons";
import { Textarea } from "@/shared/ui/TextField";
import { useToast } from "@/shared/ui/Toast";
import {
  applyToVacancy,
  myApplicationForQuery,
  myVacanciesQuery,
  setApplicationStatus,
  templatesQuery,
  vacancyAction,
  vacancyApplicationsQuery,
  vacancyQuery,
} from "./api";
import { VacancyChatButton } from "./VacancyChatButton";
import { COVER_MAX, isRefusal, vacancyName } from "./view";

const statusOf = (e: unknown) => (e instanceof ApiError ? e.status : undefined);
const APP_TONE = { new: "info", invited: "success", rejected: "neutral" } as const;

/** `/vacancies/{id}`: details; the employer manages it and its applications, others apply. */
export function VacancyScreen({ id }: { id: number }) {
  const t = useTranslations("vacancies");
  const logout = useLogout();
  return (
    <RequireUser>
      {(me) => (
        <AppLayout
          viewer={viewerOf(me)}
          active="vacancies"
          bar={<AppBar title={t("detail.title")} backHref="/vacancies" />}
          onLogout={() => logout.mutate()}
        >
          <Body id={id} />
        </AppLayout>
      )}
    </RequireUser>
  );
}

function Body({ id }: { id: number }) {
  const t = useTranslations("vacancies");
  const locale = useLocale() as AppLocale;
  const vacancy = useQuery(vacancyQuery(locale, id));
  // No owner field in Vacancy: the employer is whoever has it in GET /vacancies/my.
  const mine = useQuery(myVacanciesQuery(locale));
  const templates = useQuery(templatesQuery(locale));

  if (vacancy.isPending) {
    return (
      <PageContainer className="max-w-[880px]">
        <div role="status" aria-label={t("loading")}>
          <VacancyCardSkeleton />
        </div>
      </PageContainer>
    );
  }
  if (!vacancy.data) {
    const status = statusOf(vacancy.error);
    return (
      <PageContainer className="max-w-[880px]">
        {status === 403 || status === 404 ? (
          <EmptyState
            icon="briefcase"
            title={t("detail.unavailableTitle")}
            text={t("detail.unavailableText")}
            action={<ButtonLink href="/vacancies">{t("detail.toList")}</ButtonLink>}
          />
        ) : (
          <ErrorState
            title={t("list.errorTitle")}
            text={t("list.errorText")}
            action={
              <Button icon="refresh-cw" loading={vacancy.isRefetching} onClick={() => vacancy.refetch()}>
                {t("list.retry")}
              </Button>
            }
          />
        )}
      </PageContainer>
    );
  }

  const v = vacancy.data;
  const salary = toAmount(v.salary);
  const owner = mine.data ? mine.data.some((x) => x.id === v.id) : null;
  return (
    <PageContainer className="max-w-[880px]">
      <div className="flex flex-col gap-3">
        <div className="flex flex-wrap gap-1.5">
          <Badge tone={v.status === "active" ? "success" : "neutral"} icon={v.status === "active" ? "check-circle" : "x"}>
            {t(`status.${v.status}`)}
          </Badge>
          <Badge tone="info" icon="briefcase">
            {t(`scheduleOptions.${v.schedule}`)}
          </Badge>
        </div>
        <h1 className="text-h1 font-semibold wrap-break-word lg:text-h1-lg">
          {vacancyName(v, templates.data) ?? t("untitled")}
        </h1>
        {salary !== null ? <Price amount={salary} size="L" /> : <span className="text-text-secondary">{t("salaryOpen")}</span>}
      </div>

      <section className={cardClass} aria-label={t("detail.title")}>
        <KeyValueRow icon="briefcase" label={t("employer")}>{v.employer_name}</KeyValueRow>
        <KeyValueRow icon="map-pin" label={t("district")}>{v.district.name}</KeyValueRow>
        <KeyValueRow icon="clock" label={t("schedule")}>{t(`scheduleOptions.${v.schedule}`)}</KeyValueRow>
        <KeyValueRow icon="calendar" label={t("term")}>
          {t("expires", { date: formatDate(v.expires_at) })} · {t("posted", { date: formatRelativeTime(v.created_at, locale) })}
        </KeyValueRow>
      </section>

      {v.description?.trim() && (
        <section className={cardClass} aria-labelledby="vac-desc">
          <h2 id="vac-desc" className="text-h3 font-semibold">{t("detail.description")}</h2>
          <p className="whitespace-pre-line wrap-break-word">{v.description}</p>
        </section>
      )}
      {v.requirements?.trim() && (
        <section className={cardClass} aria-labelledby="vac-req">
          <h2 id="vac-req" className="text-h3 font-semibold">{t("detail.requirements")}</h2>
          <p className="whitespace-pre-line wrap-break-word">{v.requirements}</p>
        </section>
      )}

      {owner === null ? (
        mine.isPending ? null : (
          <Banner
            tone="warning"
            icon="alert-circle"
            action={
              <Button size="S" variant="secondary" icon="refresh-cw" loading={mine.isRefetching} onClick={() => mine.refetch()}>
                {t("list.retry")}
              </Button>
            }
          >
            {t("detail.ownerCheckFailed")}
          </Banner>
        )
      ) : owner ? (
        <>
          <OwnerPanel vacancy={v} />
          <Applications vacancyId={v.id} />
        </>
      ) : (
        <ApplyPanel vacancy={v} />
      )}
    </PageContainer>
  );
}

function OwnerPanel({ vacancy }: { vacancy: Vacancy }) {
  const t = useTranslations("vacancies.owner");
  const locale = useLocale() as AppLocale;
  const client = useQueryClient();
  const toast = useToast();
  const [confirming, setConfirming] = useState(false);
  const busy = useRef(false);
  const run = useMutation({
    mutationFn: (action: "close" | "extend") => vacancyAction(vacancy.id, action),
    onSuccess: (next, action) => {
      setConfirming(false);
      client.setQueryData(vacancyQuery(locale, vacancy.id).queryKey, next);
      void client.invalidateQueries({ queryKey: ["vacancies", "my"] });
      void client.invalidateQueries({ queryKey: ["vacancies", "list"] });
      toast({ kind: "success", text: action === "close" ? t("closed") : t("extended") });
    },
    onSettled: () => {
      busy.current = false;
    },
  });
  const go = (action: "close" | "extend") => {
    if (busy.current) return;
    busy.current = true;
    run.mutate(action);
  };
  const status = statusOf(run.error);

  return (
    <section className={cardClass} aria-labelledby="vac-owner">
      <h2 id="vac-owner" className="text-h3 font-semibold">{t("title")}</h2>
      {run.isError && (
        <Banner
          tone={isRefusal(status) ? "danger" : "warning"}
          icon="alert-circle"
          action={
            isRefusal(status) ? undefined : (
              <Button
                size="S"
                variant="secondary"
                icon="refresh-cw"
                onClick={() => {
                  run.reset();
                  void client.invalidateQueries({ queryKey: vacancyQuery(locale, vacancy.id).queryKey });
                }}
              >
                {t("refresh")}
              </Button>
            )
          }
        >
          {isRefusal(status) ? t("refused") : t("unknown")}
        </Banner>
      )}
      {confirming ? (
        <div className="flex flex-col gap-2">
          <p className="text-sm">{t("closeConfirm")}</p>
          <div className="flex flex-wrap gap-2">
            <Button variant="danger" loading={run.isPending} onClick={() => go("close")}>
              {t("closeYes")}
            </Button>
            <Button variant="ghost" disabled={run.isPending} onClick={() => setConfirming(false)}>
              {t("cancel")}
            </Button>
          </div>
        </div>
      ) : (
        <div className="flex flex-wrap gap-2">
          <ButtonLink href={`/vacancies/${vacancy.id}/edit`} variant="secondary" icon="settings">
            {t("edit")}
          </ButtonLink>
          <Button variant="secondary" icon="clock" loading={run.isPending && run.variables === "extend"} disabled={run.isPending} onClick={() => go("extend")}>
            {t("extend")}
          </Button>
          {vacancy.status === "active" && (
            <Button variant="ghost" icon="x" disabled={run.isPending} onClick={() => setConfirming(true)}>
              {t("close")}
            </Button>
          )}
        </div>
      )}
    </section>
  );
}

function Applications({ vacancyId }: { vacancyId: number }) {
  const t = useTranslations("vacancies");
  const list = useInfiniteQuery(vacancyApplicationsQuery(vacancyId));
  const items = list.data?.pages.flatMap((p) => p.results) ?? [];

  let body;
  if (list.isPending) {
    body = (
      <div role="status" aria-label={t("loading")}>
        <ListRowsSkeleton rows={2} />
      </div>
    );
  } else if (!list.data) {
    body = (
      <InlineError
        title={t("apps.errorTitle")}
        text={t("list.errorText")}
        action={
          <Button variant="secondary" icon="refresh-cw" loading={list.isRefetching} onClick={() => list.refetch()}>
            {t("list.retry")}
          </Button>
        }
      />
    );
  } else if (items.length === 0) {
    body = <p className="text-sm text-text-secondary">{t("apps.emptyText")}</p>;
  } else {
    body = (
      <>
        <p className="text-xs text-text-secondary">{t("apps.anonymous")}</p>
        <ul className="flex flex-col gap-2">
          {items.map((a) => (
            <ApplicationRow key={a.id} vacancyId={vacancyId} application={a} />
          ))}
        </ul>
        {list.hasNextPage && (
          <Button variant="secondary" className="self-center" loading={list.isFetchingNextPage} onClick={() => list.fetchNextPage()}>
            {t("list.loadMore")}
          </Button>
        )}
      </>
    );
  }
  return (
    <section className={cardClass} aria-labelledby="vac-apps">
      <h2 id="vac-apps" className="text-h3 font-semibold">
        {t("apps.title")}
        {items.length > 0 && <span className="text-text-secondary"> · {items.length}{list.hasNextPage ? "+" : ""}</span>}
      </h2>
      {body}
    </section>
  );
}

function ApplicationRow({ vacancyId, application }: { vacancyId: number; application: Application }) {
  const t = useTranslations("vacancies");
  const locale = useLocale() as AppLocale;
  const client = useQueryClient();
  const toast = useToast();
  const busy = useRef(false);
  const set = useMutation({
    mutationFn: (status: "invited" | "rejected") => setApplicationStatus(vacancyId, application.id, status),
    onSuccess: (_next, status) => {
      void client.invalidateQueries({ queryKey: vacancyApplicationsQuery(vacancyId).queryKey });
      toast({ kind: "success", text: status === "invited" ? t("apps.invited") : t("apps.rejected") });
    },
    onSettled: () => {
      busy.current = false;
    },
  });
  const go = (status: "invited" | "rejected") => {
    if (busy.current) return;
    busy.current = true;
    set.mutate(status);
  };
  const status = statusOf(set.error);
  return (
    <li className="flex flex-col gap-2 rounded-md border border-border p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Badge tone={APP_TONE[application.status]}>{t(`appStatus.${application.status}`)}</Badge>
        <time dateTime={application.created_at} className="text-xs text-text-secondary">
          {formatRelativeTime(application.created_at, locale)}
        </time>
      </div>
      <p className="text-sm whitespace-pre-line wrap-break-word">
        {application.cover_text?.trim() || <span className="text-text-secondary">{t("apps.noCover")}</span>}
      </p>
      {set.isError && (
        <Banner tone={isRefusal(status) ? "danger" : "warning"} icon="alert-circle">
          {isRefusal(status) ? t("apps.refused") : t("apps.unknown")}
        </Banner>
      )}
      <div className="flex flex-wrap gap-2">
        {application.status === "new" && !set.isError && (
          <>
            <Button size="S" icon="check" loading={set.isPending && set.variables === "invited"} disabled={set.isPending} onClick={() => go("invited")}>
              {t("apps.invite")}
            </Button>
            <Button size="S" variant="ghost" icon="x" loading={set.isPending && set.variables === "rejected"} disabled={set.isPending} onClick={() => go("rejected")}>
              {t("apps.reject")}
            </Button>
          </>
        )}
        {set.isError && !isRefusal(status) && (
          <Button size="S" variant="secondary" icon="refresh-cw" onClick={() => { set.reset(); void client.invalidateQueries({ queryKey: vacancyApplicationsQuery(vacancyId).queryKey }); }}>
            {t("owner.refresh")}
          </Button>
        )}
        {application.status === "invited" && <VacancyChatButton applicationId={application.id} />}
      </div>
    </li>
  );
}

function ApplyPanel({ vacancy }: { vacancy: Vacancy }) {
  const t = useTranslations("vacancies");
  const client = useQueryClient();
  const existing = useQuery(myApplicationForQuery(vacancy.id));
  const [cover, setCover] = useState("");
  const sending = useRef(false);
  const send = useMutation({
    mutationFn: () => applyToVacancy(vacancy.id, cover.trim()),
    onSuccess: (application) => {
      client.setQueryData(myApplicationForQuery(vacancy.id).queryKey, application);
      void client.invalidateQueries({ queryKey: ["vacancies", "applications", "my", "list"] });
    },
    onError: () => void existing.refetch(),
    onSettled: () => {
      sending.current = false;
    },
  });

  if (existing.isPending) return null;
  if (existing.data) {
    const a = existing.data;
    return (
      <section className={cardClass} aria-labelledby="vac-mine">
        <h2 id="vac-mine" className="text-h3 font-semibold">
          {send.isSuccess ? t("apply.sent") : t("apply.yours", { status: t(`appStatus.${a.status}`) })}
        </h2>
        {a.cover_text?.trim() && <p className="text-sm whitespace-pre-line wrap-break-word text-text-secondary">{a.cover_text}</p>}
        {a.status === "invited" && (
          <>
            <p className="text-sm">{t("apply.invitedText")}</p>
            <VacancyChatButton applicationId={a.id} />
          </>
        )}
      </section>
    );
  }
  if (vacancy.status === "closed") {
    return (
      <Banner tone="neutral" icon="info">
        {t("detail.closedBanner")}
      </Banner>
    );
  }
  const status = statusOf(send.error);
  if (send.isError && isRefusal(status)) {
    return (
      <Banner tone="danger" icon="alert-circle">
        {t("apply.refused")}
      </Banner>
    );
  }
  if (send.isError) {
    return (
      <Banner
        tone="warning"
        icon="alert-circle"
        action={
          <div className="flex flex-wrap gap-2">
            <Button size="S" variant="secondary" icon="refresh-cw" loading={existing.isFetching} onClick={() => existing.refetch()}>
              {t("apply.checkAgain")}
            </Button>
            {existing.isSuccess && !existing.isFetching && existing.dataUpdatedAt > send.submittedAt && (
              <Button size="S" variant="ghost" onClick={() => send.reset()}>
                {t("apply.sendAgain")}
              </Button>
            )}
          </div>
        }
      >
        {t("apply.unknown")}
      </Banner>
    );
  }
  return (
    <section className={cardClass} aria-labelledby="vac-apply">
      <h2 id="vac-apply" className="text-h3 font-semibold">{t("apply.title")}</h2>
      <form
        className="flex flex-col gap-3"
        onSubmit={(e) => {
          e.preventDefault();
          if (sending.current) return;
          sending.current = true;
          send.mutate();
        }}
      >
        <Textarea
          label={t("apply.cover")}
          labelNote={t("apply.optional")}
          helper={t("apply.coverHelper")}
          value={cover}
          maxLength={COVER_MAX}
          showCounter
          rows={4}
          disabled={send.isPending}
          onChange={(e) => setCover(e.target.value)}
        />
        <Button type="submit" loading={send.isPending} fullWidth>
          {t("apply.submit")}
        </Button>
      </form>
    </section>
  );
}
