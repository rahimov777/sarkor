"use client";

import { useInfiniteQuery } from "@tanstack/react-query";
import { useLocale, useTranslations } from "next-intl";
import { RequireUser, useLogout, viewerOf } from "@/features/auth";
import type { AppLocale } from "@/i18n/routing";
import type { Task } from "@/shared/api/marketplace";
import { AppLayout } from "@/shared/layout/Layouts";
import { AppBar } from "@/shared/layout/MobileBars";
import { PageContainer } from "@/shared/layout/PageParts";
import { Button, ButtonLink } from "@/shared/ui/Button";
import { TaskCard, TaskCardFeedFooter, TaskCardOwnerFooter } from "@/shared/ui/Cards";
import { EmptyState, ErrorState, InlineError } from "@/shared/ui/Feedback";
import { TaskCardSkeleton } from "@/shared/ui/Skeletons";
import { myListQuery } from "./api";
import { cardType, taskBudget, taskWhen, trustLevelOf } from "./view";

export type MyListKind = "my" | "assigned";

/** `/my/tasks` (customer: GET /tasks/my) and `/my/jobs` (executor: GET /tasks/assigned). */
export function MyTasksScreen({ kind }: { kind: MyListKind }) {
  const t = useTranslations("common.nav.tabs");
  const logout = useLogout();
  return (
    <RequireUser>
      {(me) => (
        <AppLayout
          viewer={viewerOf(me)}
          active={kind === "my" ? "myTasks" : "myJobs"}
          bar={<AppBar title={kind === "my" ? t("myTasks") : t("myJobs")} />}
          onLogout={() => logout.mutate()}
        >
          <MyList kind={kind} />
        </AppLayout>
      )}
    </RequireUser>
  );
}

function MyList({ kind }: { kind: MyListKind }) {
  const t = useTranslations("tasks.my");
  const tf = useTranslations("tasks.feed");
  const tn = useTranslations("common.nav.tabs");
  const tc = useTranslations("common");
  const locale = useLocale() as AppLocale;
  // staleTime 0: coming back after an action shows the stored list and refreshes it quietly.
  const list = useInfiniteQuery({ ...myListQuery(locale, kind), staleTime: 0 });
  const tasks = list.data?.pages.flatMap((p) => p.results) ?? [];

  let body;
  if (list.isPending) {
    body = (
      <div role="status" aria-label={tc("loading")} className="flex flex-col gap-3">
        <TaskCardSkeleton />
        <TaskCardSkeleton />
      </div>
    );
  } else if (!list.data) {
    body = (
      <ErrorState
        title={t("errorTitle")}
        text={tf("errorText")}
        action={
          <Button icon="refresh-cw" loading={list.isRefetching} onClick={() => list.refetch()}>
            {tf("retry")}
          </Button>
        }
      />
    );
  } else if (tasks.length === 0) {
    body =
      kind === "my" ? (
        <EmptyState
          icon="clipboard-list"
          title={t("emptyTitle")}
          text={t("emptyText")}
          action={<ButtonLink href="/tasks/new">{tc("nav.post")}</ButtonLink>}
        />
      ) : (
        <EmptyState
          icon="search"
          title={t("jobsEmptyTitle")}
          text={t("jobsEmptyText")}
          action={<ButtonLink href="/tasks">{tn("findTasks")}</ButtonLink>}
        />
      );
  } else {
    body = (
      <>
        <ul className="grid gap-3 lg:grid-cols-2">
          {tasks.map((task) => (
            <li key={task.id} className="flex">
              <MyTaskCard task={task} kind={kind} />
            </li>
          ))}
        </ul>
        {list.isFetchNextPageError && (
          <InlineError
            title={tf("moreError")}
            text={tf("errorText")}
            action={
              <Button variant="secondary" icon="refresh-cw" onClick={() => list.fetchNextPage()}>
                {tf("retry")}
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
            {tf("loadMore")}
          </Button>
        )}
      </>
    );
  }

  return (
    <PageContainer className="max-w-[880px]">
      <h1 className="hidden text-h1-lg font-semibold lg:block">
        {kind === "my" ? tn("myTasks") : tn("myJobs")}
      </h1>
      {body}
    </PageContainer>
  );
}

/**
 * A task in "my" lists: its status instead of the posted time. The customer sees the selected
 * executor (or the offer count while open); the executor sees the customer.
 */
export function MyTaskCard({ task, kind }: { task: Task; kind: MyListKind }) {
  const tf = useTranslations("tasks.feed");
  const tc = useTranslations("common.time");
  const when = taskWhen(task, { asap: tc("asap"), today: tf("today"), flexible: tc("flexible") });
  const person = kind === "my" ? task.executor : task.customer;
  return (
    <TaskCard
      href={`/tasks/${task.id}`}
      type={cardType(task)}
      title={task.description}
      price={taskBudget(task)}
      location={task.district.name}
      when={when.text}
      flexible={when.flexible}
      status={task.status}
      footer={
        person ? (
          <TaskCardOwnerFooter name={person.name} trust={trustLevelOf(person.trust_level)} />
        ) : (
          <TaskCardFeedFooter offers={task.responses_count} />
        )
      }
    />
  );
}
