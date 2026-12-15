"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { useRef, useState } from "react";
import { ApiError } from "@/shared/api/error";
import type { Task } from "@/shared/api/marketplace";
import { RatingInput, type RatingValue } from "@/shared/forms/RatingInput";
import { Button } from "@/shared/ui/Button";
import { cardClass } from "@/shared/ui/Cards";
import { Banner } from "@/shared/ui/Feedback";
import { Textarea } from "@/shared/ui/TextField";
import { myTaskReviewQuery, sendReview } from "./api";

const TEXT_MAX = 1000;

/**
 * The customer's review of the executor once the task is completed.
 * - Before the form is offered, the executor's reviews are read (GET /executors/{id}/reviews) and
 *   a review of this task by this viewer is shown as already given: only what the backend returns.
 * - POST /tasks/{id}/reviews is sent once (a ref blocks double taps; never retried on its own).
 * - Any refusal or unclear failure reads the reviews again instead of sending again: if the review
 *   is there, it is shown; if not, the refusal (or the unclear outcome) is said as it is.
 */
export function ReviewCard({ task, meId }: { task: Task; meId: number }) {
  const t = useTranslations("tasks.review");
  const client = useQueryClient();
  const executorId = task.executor!.id;
  const existing = useQuery(myTaskReviewQuery(executorId, task.id, meId));
  const [rating, setRating] = useState<RatingValue | null>(null);
  const [text, setText] = useState("");
  const [missing, setMissing] = useState(false);
  const sending = useRef(false);
  const send = useMutation({
    mutationFn: () =>
      sendReview(task.id, { rating: rating!, ...(text.trim() ? { text: text.trim() } : {}) }),
    onSuccess: (review) => {
      client.setQueryData(myTaskReviewQuery(executorId, task.id, meId).queryKey, review);
    },
    onError: () => {
      void existing.refetch();
    },
    onSettled: () => {
      sending.current = false;
    },
  });

  if (existing.isPending) return null;
  if (existing.data) {
    return (
      <Banner tone="success" icon="check-circle" title={send.isSuccess ? t("sent") : t("given")}>
        {t("givenRating", { rating: existing.data.rating })}
      </Banner>
    );
  }

  const error = send.error;
  const refused = error instanceof ApiError && error.status >= 400 && error.status < 500 && error.status !== 401;
  if (error && !refused) {
    return (
      <Banner
        tone="warning"
        icon="alert-circle"
        action={
          <div className="flex flex-wrap gap-2">
            <Button size="S" variant="secondary" icon="refresh-cw" loading={existing.isFetching} onClick={() => existing.refetch()}>
              {t("checkAgain")}
            </Button>
            {/* Only after a fresh read found no review: the user, not the app, sends again. */}
            {existing.isSuccess && !existing.isFetching && existing.dataUpdatedAt > send.submittedAt && (
              <Button size="S" variant="ghost" onClick={() => send.reset()}>
                {t("sendAgain")}
              </Button>
            )}
          </div>
        }
      >
        {t("unknown")}
      </Banner>
    );
  }
  if (refused) {
    return (
      <Banner tone="danger" icon="alert-circle">
        {error.status === 403 ? t("forbidden") : t("refused")}
      </Banner>
    );
  }
  return (
    <section className={cardClass} aria-labelledby="review-title">
      <h2 id="review-title" className="text-h3 font-semibold">
        {t("title", { name: task.executor?.name ?? "" })}
      </h2>
      <p className="text-sm text-text-secondary">{t("text")}</p>
      <form
        className="flex flex-col gap-3"
        onSubmit={(e) => {
          e.preventDefault();
          if (!rating) return setMissing(true);
          if (sending.current) return;
          sending.current = true;
          send.mutate();
        }}
      >
        <RatingInput
          label={t("rating")}
          value={rating}
          onValueChange={(v) => {
            setRating(v);
            setMissing(false);
          }}
          error={missing ? t("ratingRequired") : undefined}
        />
        <Textarea
          label={t("comment")}
          labelNote={t("optional")}
          value={text}
          maxLength={TEXT_MAX}
          showCounter
          rows={3}
          disabled={send.isPending}
          onChange={(e) => setText(e.target.value)}
        />
        <Button type="submit" loading={send.isPending} fullWidth>
          {t("submit")}
        </Button>
      </form>
    </section>
  );
}
