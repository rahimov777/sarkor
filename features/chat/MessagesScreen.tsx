"use client";

import { useQueries, useQuery, type UseQueryResult } from "@tanstack/react-query";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useMemo, useState } from "react";
import { RequireUser, useLogout, viewerOf } from "@/features/auth";
import { taskQuery } from "@/features/tasks/api";
import type { AppLocale } from "@/i18n/routing";
import type { Conversation, Task } from "@/shared/api/marketplace";
import type { Me } from "@/shared/api/schemas";
import { ConversationLayout } from "@/shared/layout/Layouts";
import { AppBar } from "@/shared/layout/MobileBars";
import { Button, ButtonLink } from "@/shared/ui/Button";
import { Banner, EmptyState, ErrorState, OfflineIndicator } from "@/shared/ui/Feedback";
import { ListRowsSkeleton, SkeletonGroup } from "@/shared/ui/Skeletons";
import { CONVERSATIONS_REFRESH_MS, conversationsQuery } from "./api";
import { ChatHeader, ConversationRow, useOnline } from "./ChatParts";
import { Composer, ThreadView } from "./ThreadView";
import { useThread } from "./useThread";
import {
  conversationAccess,
  isVacancyChat,
  safetyKey,
  sortByActivity,
  taskIdsOf,
  type ConversationAccess,
} from "./thread";

/**
 * `/messages` and `/messages/[id]` (M09/M10, D09). Batch 3B, part 1: the list and the conversation
 * shell. Messages, paging, polling for messages, sending and the last-message preview wait for
 * the Backend's answers on message order and cursors, so none of them is here.
 */
export function MessagesScreen({ id }: { id?: number }) {
  return <RequireUser>{(me) => <Messages me={me} id={id} />}</RequireUser>;
}

type TaskResult = UseQueryResult<Task>;

function Messages({ me, id }: { me: Me; id?: number }) {
  const t = useTranslations("chat");
  const locale = useLocale() as AppLocale;
  const logout = useLogout();
  const viewer = viewerOf(me);
  const online = useOnline();

  // A whole plain array each time, so a refresh never depends on message order. It keeps its data
  // while it refreshes and stops in a hidden tab.
  const list = useQuery({
    ...conversationsQuery(),
    refetchInterval: CONVERSATIONS_REFRESH_MS,
    refetchIntervalInBackground: false,
  });
  const sorted = useMemo(() => (list.data ? sortByActivity(list.data) : undefined), [list.data]);

  // One query per task, through the task page's own cache key: a task already read is reused,
  // and each id is asked for once however many rows share it.
  const taskIds = useMemo(() => (sorted ? taskIdsOf(sorted) : []), [sorted]);
  const taskResults = useQueries({ queries: taskIds.map((taskId) => taskQuery(locale, taskId)) });
  const tasks = new Map<number, TaskResult>(taskIds.map((taskId, i) => [taskId, taskResults[i]]));
  const taskOf = (c: Conversation) => (isVacancyChat(c) ? undefined : tasks.get(c.task_id)?.data);

  const listPane = (
    <>
      {!online && <OfflineIndicator />}
      <ConversationList
        list={list}
        sorted={sorted}
        meId={me.id}
        activeId={id}
        taskOf={taskOf}
      />
    </>
  );

  const current = id === undefined ? undefined : sorted?.find((c) => c.id === id);
  const currentTask = current && !isVacancyChat(current) ? tasks.get(current.task_id) : undefined;
  const access = conversationAccess(current, !!list.data, {
    loading: !!currentTask?.isPending,
    data: currentTask?.data,
  });
  const thread = useThread(id ?? null, me.id, access.state === "ready");

  return (
    <ConversationLayout
      view={id === undefined ? "list" : "conversation"}
      viewer={viewer}
      active="messages"
      onLogout={() => logout.mutate()}
      listTitle={t("title")}
      listBar={<AppBar title={t("title")} />}
      list={listPane}
      header={
        id === undefined ? undefined : (
          <>
            <ChatHeader conversation={current} meId={me.id} task={currentTask?.data} />
            {!online && <OfflineIndicator />}
          </>
        )
      }
      messagesLabel={t("messagesLabel")}
      messages={
        id === undefined ? (
          <p className="m-auto max-w-xs text-center text-body text-text-secondary">{t("choose")}</p>
        ) : (
          <ConversationPane key={id} list={list} access={access} conversationId={id} meId={me.id} thread={thread} />
        )
      }
      composer={
        id !== undefined && access.state === "ready" ? (
          <Composer key={id} thread={thread} online={online} ready={!!thread.history.data} />
        ) : undefined
      }
    />
  );
}

function ConversationList({
  list,
  sorted,
  meId,
  activeId,
  taskOf,
}: {
  list: UseQueryResult<Conversation[]>;
  sorted: Conversation[] | undefined;
  meId: number;
  activeId?: number;
  taskOf: (c: Conversation) => Task | undefined;
}) {
  const t = useTranslations("chat");
  if (list.isPending) {
    return (
      <SkeletonGroup className="p-4">
        <ListRowsSkeleton rows={4} />
      </SkeletonGroup>
    );
  }
  if (!sorted) {
    return (
      <div className="p-4">
        <ErrorState
          title={t("errorTitle")}
          text={t("errorText")}
          action={
            <Button icon="refresh-cw" loading={list.isRefetching} onClick={() => list.refetch()}>
              {t("retry")}
            </Button>
          }
        />
      </div>
    );
  }
  if (sorted.length === 0) {
    return (
      <div className="p-4">
        <EmptyState
          icon="message-square"
          title={t("emptyTitle")}
          text={t("emptyText")}
          action={
            <ButtonLink href="/dashboard" variant="secondary">
              {t("toHome")}
            </ButtonLink>
          }
        />
      </div>
    );
  }
  return (
    <ul aria-label={t("title")}>
      {sorted.map((c) => (
        <ConversationRow
          key={c.id}
          conversation={c}
          meId={meId}
          task={taskOf(c)}
          active={c.id === activeId}
          now={list.dataUpdatedAt}
        />
      ))}
    </ul>
  );
}

/** Everything the conversation shows before messages exist: its states and the safety banner. */
function ConversationPane({
  list,
  access,
  conversationId,
  meId,
  thread,
}: {
  list: UseQueryResult<Conversation[]>;
  access: ConversationAccess;
  conversationId: number;
  meId: number;
  thread: ReturnType<typeof useThread>;
}) {
  const t = useTranslations("chat");

  const skeleton = (
    <SkeletonGroup>
      <ListRowsSkeleton rows={2} />
    </SkeletonGroup>
  );
  if (list.isPending) return skeleton;
  if (!list.data) {
    return (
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
  }
  if (access.state === "loading") return skeleton;
  if (access.state === "missing") {
    return <Unavailable title={t("unavailableTitle")} text={t("unavailableText")} />;
  }
  if (access.state === "vacancy") {
    return <Unavailable title={t("unavailableTitle")} text={t("vacancyUnavailable")} />;
  }
  if (access.state === "outOfScope") {
    return <Unavailable title={t("unavailableTitle")} text={t("deliveryUnavailable")} />;
  }
  return <ReadyPane conversationId={conversationId} meId={meId} thread={thread} />;
}

function Unavailable({ title, text }: { title: string; text: string }) {
  const t = useTranslations("chat");
  return (
    <div className="m-auto w-full max-w-md">
      <EmptyState
        icon="lock"
        title={title}
        text={text}
        action={
          <ButtonLink href="/messages" variant="secondary">
            {t("toList")}
          </ButtonLink>
        }
      />
    </div>
  );
}

function ReadyPane({
  conversationId,
  meId,
  thread,
}: {
  conversationId: number;
  meId: number;
  thread: ReturnType<typeof useThread>;
}) {
  const t = useTranslations("chat");
  // Rendered only in the browser (after RequireUser has the user), so storage is readable here.
  const [firstOpen] = useState(() => {
    try {
      return localStorage.getItem(safetyKey(meId, conversationId)) === null;
    } catch {
      return true;
    }
  });
  useEffect(() => {
    try {
      localStorage.setItem(safetyKey(meId, conversationId), "1");
    } catch {
      // Private mode: the banner simply shows again next time.
    }
  }, [conversationId, meId]);

  return (
    <>
      {firstOpen && (
        <Banner tone="safety" title={t("safetyTitle")}>
          {t("safetyText")}
        </Banner>
      )}
      <ThreadView thread={thread} meId={meId} />
    </>
  );
}
