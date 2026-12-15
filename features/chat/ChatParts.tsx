"use client";

import { useTranslations } from "next-intl";
import { useSyncExternalStore } from "react";
import { Link } from "@/i18n/navigation";
import { trustLevelOf } from "@/features/tasks/rules";
import type { Conversation, Task } from "@/shared/api/marketplace";
import { cn } from "@/shared/lib/cn";
import { formatDayMonth, formatTime } from "@/shared/lib/format";
import { StatusBadge } from "@/shared/ui/Badge";
import { Avatar } from "@/shared/ui/Display";
import { IconLink } from "@/shared/ui/IconButton";
import { Icon } from "@/shared/ui/icons";
import { TrustBadge } from "@/shared/ui/TrustBadge";
import { counterpart, daysAgo, isVacancyChat } from "./thread";

type TaskUser = Task["customer"];

function subscribeOnline(onChange: () => void) {
  window.addEventListener("online", onChange);
  window.addEventListener("offline", onChange);
  return () => {
    window.removeEventListener("online", onChange);
    window.removeEventListener("offline", onChange);
  };
}

/** The browser's own connection flag; the server render assumes online. */
export const useOnline = () =>
  useSyncExternalStore(subscribeOnline, () => navigator.onLine, () => true);

/** Who the row or header is about: a name only when the task names that exact user. */
function usePerson(c: Conversation, meId: number, task: Task | undefined) {
  const t = useTranslations("chat");
  const other = counterpart<TaskUser>(c, meId, task);
  const user = other?.user ?? null;
  // A vacancy chat has no task, and the contract does not say which side the employer is.
  const side = other && !isVacancyChat(c) ? other.side : "participant";
  return { user, name: user?.name ?? t(side) };
}

/** Task description, "Task № 12" without the task, or the vacancy label. Nothing is made up. */
function useContextLine(c: Conversation, task: Task | undefined) {
  const t = useTranslations("chat");
  if (isVacancyChat(c)) return t("vacancyChat");
  return task?.description.trim() || t("taskNumber", { id: c.task_id });
}

/** "15:42" today, "Yesterday", then "28.11" (Dushanbe time, like the rest of the app). */
function useRowTime(iso: string, now: number) {
  const t = useTranslations("chat");
  const days = daysAgo(iso, now);
  if (days === null) return "";
  if (days <= 0) return formatTime(iso);
  if (days === 1) return t("yesterday");
  return formatDayMonth(iso);
}

/** M10 row: avatar, name, time, context line, unread badge (confirmed `unread_count`). */
export function ConversationRow({
  conversation: c,
  meId,
  task,
  active,
  now,
}: {
  conversation: Conversation;
  meId: number;
  task: Task | undefined;
  active: boolean;
  /** When the list was read: the clock the times are relative to. */
  now: number;
}) {
  const t = useTranslations("chat");
  const { user, name } = usePerson(c, meId, task);
  const context = useContextLine(c, task);
  const time = useRowTime(c.updated_at, now);
  const unread = c.unread_count;
  return (
    <li>
      <Link
        href={`/messages/${c.id}`}
        aria-current={active ? "page" : undefined}
        className={cn(
          "focus-ring-inset flex items-center gap-3 border-b border-divider px-4 py-3 text-text-primary",
          active ? "bg-primary-subtle" : "bg-surface",
        )}
      >
        <Avatar name={user?.name} size="L" />
        <span className="flex min-w-0 flex-1 flex-col gap-0.5">
          <span className="flex items-baseline justify-between gap-2">
            <b className="truncate text-body font-semibold">{name}</b>
            <span
              className={cn(
                "shrink-0 text-[13px] tabular-nums",
                unread > 0 ? "font-semibold text-primary-strong" : "text-text-secondary",
              )}
            >
              {time}
            </span>
          </span>
          <span className="flex items-center justify-between gap-2">
            <span className="truncate text-[13px] leading-5 text-text-secondary">{context}</span>
            {unread > 0 && (
              <>
                <span
                  aria-hidden="true"
                  className="flex h-[22px] min-w-[22px] shrink-0 items-center justify-center rounded-full bg-primary px-1.5 text-xs font-semibold text-on-primary tabular-nums"
                >
                  {unread > 99 ? "99+" : unread}
                </span>
                <span className="sr-only">{t("unread", { count: unread })}</span>
              </>
            )}
          </span>
        </span>
      </Link>
    </li>
  );
}

/** M09 header: back (phones), the other person, and the task strip. No phone, no price. */
export function ChatHeader({
  conversation,
  meId,
  task,
}: {
  conversation?: Conversation;
  meId: number;
  task: Task | undefined;
}) {
  const tc = useTranslations("common.actions");
  const t = useTranslations("chat");
  return (
    <header className="shrink-0 border-b border-border bg-surface pt-[env(safe-area-inset-top)] lg:pt-0">
      <div className="flex min-h-[60px] items-center gap-1 px-1 py-1.5 lg:px-3">
        <span className="lg:hidden">
          <IconLink href="/messages" icon="arrow-left" label={tc("back")} />
        </span>
        {conversation ? (
          <HeaderPerson conversation={conversation} meId={meId} task={task} />
        ) : (
          <h2 className="truncate pl-2 text-appbar font-semibold">{t("title")}</h2>
        )}
      </div>
      {conversation && !isVacancyChat(conversation) && (
        <TaskStrip taskId={conversation.task_id} task={task} />
      )}
    </header>
  );
}

function HeaderPerson({ conversation, meId, task }: { conversation: Conversation; meId: number; task: Task | undefined }) {
  const { user, name } = usePerson(conversation, meId, task);
  return (
    <>
      <Avatar name={user?.name} />
      <div className="flex min-w-0 flex-1 flex-col items-start pl-2">
        <h2 className="max-w-full truncate text-body font-semibold">{name}</h2>
        {user && <TrustBadge level={trustLevelOf(user.trust_level)} userName={user.name} hit="down" />}
      </div>
    </>
  );
}

function TaskStrip({ taskId, task }: { taskId: number; task: Task | undefined }) {
  const t = useTranslations("chat");
  return (
    <Link
      href={`/tasks/${taskId}`}
      className="focus-ring-inset flex items-center gap-2.5 border-t border-divider bg-background px-4 py-2.5 text-text-primary"
    >
      <Icon name="clipboard-list" className="text-text-secondary" />
      <span className="flex min-w-0 flex-1 flex-col items-start gap-1">
        <span className="max-w-full truncate text-sm font-semibold">
          {task?.description.trim() || t("taskNumber", { id: taskId })}
        </span>
        {task?.status && <StatusBadge status={task.status} />}
      </span>
      <Icon name="chevron-right" className="text-text-secondary" />
    </Link>
  );
}
