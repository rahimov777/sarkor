"use client";

import { useLocale, useTranslations } from "next-intl";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import type { Message } from "@/shared/api/marketplace";
import { formatDayMonth, formatTime } from "@/shared/lib/format";
import { cn } from "@/shared/lib/cn";
import { Button } from "@/shared/ui/Button";
import { Banner, ErrorState } from "@/shared/ui/Feedback";
import { Icon } from "@/shared/ui/icons";
import { daysAgo } from "./thread";
import { newDay, sendableText, TEXT_MAX } from "./messages";
import type { Outgoing, useThread } from "./useThread";

type Thread = ReturnType<typeof useThread>;

function DayLine({ iso, now }: { iso: string; now: number }) {
  const t = useTranslations("chat");
  const ago = daysAgo(iso, now);
  const label = ago === 0 ? t("today") : ago === 1 ? t("yesterday") : formatDayMonth(iso);
  return (
    <li className="flex justify-center py-1">
      <span className="rounded-full bg-surface-alt px-3 py-0.5 text-[12px] font-semibold text-text-secondary">
        {label}
      </span>
    </li>
  );
}

function Bubble({ message, mine }: { message: Message; mine: boolean }) {
  const t = useTranslations("chat");
  return (
    <li className={cn("flex", mine ? "justify-end" : "justify-start")}>
      <div
        className={cn(
          "flex max-w-[82%] flex-col gap-1 rounded-[18px] px-3.5 py-2 text-body shadow-[0_1px_1px_rgba(16,28,25,0.06)] sm:max-w-[70%]",
          mine ? "rounded-br-[6px] bg-primary text-white" : "rounded-bl-[6px] border border-border bg-surface",
        )}
      >
        {message.photo && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={message.photo} alt={t("photoAlt")} className="max-h-64 rounded-[12px] object-cover" />
        )}
        {message.text && <p className="whitespace-pre-wrap wrap-break-word">{message.text}</p>}
        {message.is_masked && (
          <p className={cn("text-[12px]", mine ? "text-white/80" : "text-text-secondary")}>{t("masked")}</p>
        )}
        <span
          className={cn(
            "flex items-center justify-end gap-1 self-end text-[11px] tabular-nums",
            mine ? "text-white/75" : "text-text-secondary",
          )}
        >
          {formatTime(message.created_at)}
          {mine && (
            <span className="inline-flex" aria-label={message.read_at ? t("read") : t("sent")}>
              <Icon name={message.read_at ? "check-circle" : "check"} size={14} />
            </span>
          )}
        </span>
      </div>
    </li>
  );
}

function Pending({ item, onRetry, onDiscard }: { item: Outgoing; onRetry: () => void; onDiscard: () => void }) {
  const t = useTranslations("chat");
  return (
    <li className="flex flex-col items-end gap-1">
      <div
        className={cn(
          "max-w-[82%] rounded-[18px] rounded-br-[6px] px-3.5 py-2 text-body sm:max-w-[70%]",
          item.state === "sending" ? "bg-primary/70 text-white" : "border border-danger bg-danger-subtle",
        )}
      >
        <p className="whitespace-pre-wrap wrap-break-word">{item.text}</p>
      </div>
      {item.state === "sending" ? (
        <span className="text-[12px] text-text-secondary">{t("sending")}</span>
      ) : (
        <div className="flex max-w-[82%] flex-col items-end gap-1 text-right">
          <span role="alert" className="text-[12px] text-danger-strong">
            {item.state === "unknown" ? t("sendUnknown") : (item.error ?? t("sendRefused"))}
          </span>
          <div className="flex gap-3">
            <button type="button" className="text-[13px] font-semibold text-primary-strong" onClick={onRetry}>
              {t("sendAgain")}
            </button>
            <button type="button" className="text-[13px] font-semibold text-text-secondary" onClick={onDiscard}>
              {t("discard")}
            </button>
          </div>
        </div>
      )}
    </li>
  );
}

/** The conversation's messages, oldest first by time, with date lines; follows new ones to the bottom. */
export function ThreadView({ thread, meId }: { thread: Thread; meId: number }) {
  const t = useTranslations("chat");
  const locale = useLocale();
  const end = useRef<HTMLLIElement>(null);
  const { history, outgoing } = thread;
  const messages = history.data?.messages;
  const count = (messages?.length ?? 0) + outgoing.length;

  useLayoutEffect(() => {
    end.current?.scrollIntoView({ block: "end" });
  }, [count]);

  if (history.isPending) {
    return (
      <div role="status" aria-label={t("loading")} className="flex flex-col gap-3">
        {[60, 40, 70].map((w, i) => (
          <div
            key={i}
            className={cn("h-10 animate-pulse rounded-[18px] bg-surface-alt", i % 2 ? "self-end" : "self-start")}
            style={{ width: `${w}%` }}
          />
        ))}
      </div>
    );
  }
  if (!messages) {
    return (
      <ErrorState
        title={t("historyError")}
        text={t("errorText")}
        action={
          <Button icon="refresh-cw" loading={history.isRefetching} onClick={() => history.refetch()}>
            {t("retry")}
          </Button>
        }
      />
    );
  }
  return (
    <>
      {history.data?.capped && <Banner tone="info">{t("historyCapped")}</Banner>}
      {messages.length === 0 && outgoing.length === 0 ? (
        <div className="m-auto flex max-w-xs flex-col items-center gap-2 py-6 text-center">
          <span className="flex size-14 items-center justify-center rounded-full bg-primary-subtle text-primary-strong">
            <Icon name="message-square" size={28} />
          </span>
          <b className="text-body font-semibold">{t("noMessagesTitle")}</b>
          <p className="text-sm text-text-secondary">{t("noMessagesText")}</p>
        </div>
      ) : (
        <ol className="flex flex-col gap-1.5" lang={locale}>
          {messages.map((m, i) => (
            <MessageItem
              key={m.id}
              message={m}
              prev={messages[i - 1]}
              mine={m.author === meId}
              now={history.dataUpdatedAt}
            />
          ))}
          {outgoing.map((o) => (
            <Pending
              key={o.key}
              item={o}
              onRetry={() => void thread.send(o.text, o.key)}
              onDiscard={() => thread.discard(o.key)}
            />
          ))}
          <li ref={end} aria-hidden className="h-px" />
        </ol>
      )}
    </>
  );
}

function MessageItem({
  message,
  prev,
  mine,
  now,
}: {
  message: Message;
  prev?: Message;
  mine: boolean;
  now: number;
}) {
  return (
    <>
      {newDay(prev, message) && <DayLine iso={message.created_at} now={now} />}
      <Bubble message={message} mine={mine} />
    </>
  );
}

/** Text only (photos are out of V1). Enter sends, Shift+Enter breaks the line. */
export function Composer({ thread, online, ready }: { thread: Thread; online: boolean; ready: boolean }) {
  const t = useTranslations("chat");
  const to = useTranslations("common.offline");
  const [text, setText] = useState("");
  const area = useRef<HTMLTextAreaElement>(null);
  const sendable = sendableText(text);
  const disabled = !online || !ready;

  // Grows with the text up to five lines.
  useEffect(() => {
    const el = area.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 5 * 24)}px`;
  }, [text]);

  const submit = () => {
    if (!sendable || disabled) return;
    void thread.send(sendable);
    setText("");
  };

  return (
    <form
      className="flex flex-col gap-1.5 border-t border-border bg-surface px-3 pt-3 pb-3 sm:px-4"
      onSubmit={(e) => {
        e.preventDefault();
        submit();
      }}
    >
      <div className="flex items-end gap-2">
        <label className="flex min-h-12 min-w-0 flex-1 items-center rounded-[24px] border border-border-strong bg-surface px-4 py-2.5 focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/20">
          <span className="sr-only">{t("composerLabel")}</span>
          <textarea
            ref={area}
            rows={1}
            value={text}
            maxLength={TEXT_MAX}
            disabled={disabled}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                e.preventDefault();
                submit();
              }
            }}
            placeholder={t("composerPlaceholder")}
            className="max-h-[120px] w-full resize-none bg-transparent text-body leading-6 outline-none placeholder:text-text-secondary disabled:text-text-disabled"
          />
        </label>
        <button
          type="submit"
          disabled={disabled || !sendable}
          aria-label={t("send")}
          className="flex size-12 shrink-0 items-center justify-center rounded-full bg-primary text-white transition-colors hover:bg-primary-strong disabled:bg-surface-alt disabled:text-text-disabled"
        >
          <Icon name="send" size={22} />
        </button>
      </div>
      {!online && <p className="text-[13px] leading-5 text-text-secondary">{to("bar")}</p>}
    </form>
  );
}
