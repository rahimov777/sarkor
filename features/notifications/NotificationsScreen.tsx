"use client";

import { useInfiniteQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useRef } from "react";
import { RequireUser, useLogout, viewerOf } from "@/features/auth";
import type { AppLocale } from "@/i18n/routing";
import type { Notification } from "@/shared/api/marketplace";
import { AppLayout } from "@/shared/layout/Layouts";
import { AppBar } from "@/shared/layout/MobileBars";
import { PageContainer } from "@/shared/layout/PageParts";
import { unreadNotificationsQuery } from "@/shared/layout/useUnread";
import { cn } from "@/shared/lib/cn";
import { formatRelativeTime } from "@/shared/lib/format";
import { Button, ButtonLink } from "@/shared/ui/Button";
import { EmptyState, ErrorState, InlineError } from "@/shared/ui/Feedback";
import { Icon, type IconName } from "@/shared/ui/icons";
import { ListRowsSkeleton } from "@/shared/ui/Skeletons";
import { markNotificationsRead, notificationsQuery } from "./api";

const KIND_ICON: Record<Notification["kind"], IconName> = {
  urgent_task: "zap",
  new_response: "clipboard-list",
  selected: "check-circle",
  chat_message: "message-square",
  delivery_status: "truck",
  verification: "user",
  vacancy: "briefcase",
};

/** `/notifications`: the in-app list (GET /notifications) with the unread ones marked read. */
export function NotificationsScreen() {
  const t = useTranslations("notifications");
  const logout = useLogout();
  return (
    <RequireUser>
      {(me) => (
        <AppLayout
          viewer={viewerOf(me)}
          bar={<AppBar title={t("title")} backHref="/dashboard" />}
          onLogout={() => logout.mutate()}
        >
          <List />
        </AppLayout>
      )}
    </RequireUser>
  );
}

function List() {
  const t = useTranslations("notifications");
  const locale = useLocale() as AppLocale;
  const client = useQueryClient();
  const list = useInfiniteQuery(notificationsQuery());
  const items = list.data?.pages.flatMap((p) => p.results) ?? [];
  const unreadIds = items.filter((n) => !n.read_at).map((n) => n.id);
  const marked = useRef(new Set<number>());

  // Unread ones that were shown are marked read once each (by id). A failure is left for the
  // next visit: the badge simply keeps counting them.
  const mark = useMutation({
    mutationFn: (ids: number[]) => markNotificationsRead(ids),
    onSuccess: () => client.invalidateQueries({ queryKey: unreadNotificationsQuery().queryKey }),
  });
  const key = unreadIds.join(",");
  useEffect(() => {
    if (!key) return;
    const ids = key.split(",").map(Number).filter((id) => !marked.current.has(id));
    if (!ids.length) return;
    for (const id of ids) marked.current.add(id);
    mark.mutate(ids);
    // mark is stable enough for this: one call per new set of ids.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  let body;
  if (list.isPending) {
    body = (
      <div role="status" aria-label={t("loading")}>
        <ListRowsSkeleton rows={4} />
      </div>
    );
  } else if (!list.data) {
    body = (
      <ErrorState
        title={t("errorTitle")}
        text={t("errorText")}
        action={
          <Button icon="refresh-cw" loading={list.isRefetching} onClick={() => list.refetch()}>
            {t("retry")}
          </Button>
        }
      />
    );
  } else if (items.length === 0) {
    body = (
      <EmptyState
        icon="bell"
        title={t("emptyTitle")}
        text={t("emptyText")}
        action={<ButtonLink href="/dashboard" variant="secondary">{t("toHome")}</ButtonLink>}
      />
    );
  } else {
    body = (
      <>
        <ul className="flex flex-col gap-2">
          {items.map((n) => (
            <li
              key={n.id}
              className={cn(
                "flex gap-3 rounded-lg border p-4",
                n.read_at ? "border-border bg-surface" : "border-primary/30 bg-primary-subtle/40",
              )}
            >
              <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-primary-subtle text-primary-strong">
                <Icon name={KIND_ICON[n.kind]} size={20} />
              </span>
              <div className="flex min-w-0 flex-1 flex-col gap-1">
                <div className="flex items-start justify-between gap-2">
                  <p className="min-w-0 font-semibold wrap-break-word">{n.title}</p>
                  {!n.read_at && (
                    <span className="mt-1.5 size-2 shrink-0 rounded-full bg-primary" aria-label={t("new")} />
                  )}
                </div>
                {n.body && <p className="text-sm wrap-break-word text-text-secondary">{n.body}</p>}
                <time dateTime={n.created_at} className="text-xs text-text-secondary">
                  {formatRelativeTime(n.created_at, locale)}
                </time>
              </div>
            </li>
          ))}
        </ul>
        {list.isFetchNextPageError && (
          <InlineError
            title={t("moreError")}
            text={t("errorText")}
            action={
              <Button variant="secondary" icon="refresh-cw" onClick={() => list.fetchNextPage()}>
                {t("retry")}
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
            {t("loadMore")}
          </Button>
        )}
      </>
    );
  }

  return (
    <PageContainer className="max-w-[720px]">
      <h1 className="hidden text-h1-lg font-semibold lg:block">{t("title")}</h1>
      {body}
    </PageContainer>
  );
}
