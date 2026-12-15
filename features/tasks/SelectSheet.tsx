"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useLocale, useTranslations } from "next-intl";
import { ApiError } from "@/shared/api/error";
import type { Offer, Task } from "@/shared/api/marketplace";
import { toAmount } from "@/shared/api/marketplace";
import { Button } from "@/shared/ui/Button";
import { Avatar, Price, Rating } from "@/shared/ui/Display";
import { Banner } from "@/shared/ui/Feedback";
import { Icon } from "@/shared/ui/icons";
import { Sheet } from "@/shared/ui/Sheet";
import { useToast } from "@/shared/ui/Toast";
import { TrustBadge } from "@/shared/ui/TrustBadge";
import { selectOffer, taskQuery } from "./api";
import { ratingOf, trustLevelOf } from "./view";

/**
 * M07 / D07: confirm the chosen provider. Only what the backend confirmed is promised: the
 * executor then sees the exact address and the customer's phone. The board's "other offers are
 * rejected" and "a chat opens" lines are left out (not confirmed; chat is created separately).
 */
export function SelectSheet({
  task,
  offer,
  onClose,
}: {
  task: Task;
  offer: Offer | null;
  onClose: () => void;
}) {
  const t = useTranslations("tasks.select");
  const td = useTranslations("tasks.detail");
  const tc = useTranslations("common.actions");
  const locale = useLocale();
  const client = useQueryClient();
  const toast = useToast();
  const select = useMutation({
    mutationFn: (o: Offer) => selectOffer(task.id, o.id),
    onSuccess: (next) => {
      client.setQueryData(taskQuery(locale, task.id).queryKey, next);
      void client.invalidateQueries({ queryKey: ["tasks", "offers", locale, task.id] });
      void client.invalidateQueries({ queryKey: ["tasks", "feed"] });
      onClose();
      toast({ kind: "success", text: t("done") });
    },
  });
  const error = select.error instanceof ApiError ? select.error : null;
  const conflict = !!error && error.status >= 400 && error.status < 500 && error.status !== 401;
  const e = offer?.executor;

  return (
    <Sheet
      open={!!offer}
      onOpenChange={(open) => {
        if (open || select.isPending) return;
        select.reset();
        onClose();
      }}
      title={t("title")}
      footer={
        conflict ? (
          <>
            <Button size="L" icon="refresh-cw" onClick={() => window.location.reload()}>
              {td("refresh")}
            </Button>
            <Button size="L" variant="ghost" onClick={onClose}>
              {tc("cancel")}
            </Button>
          </>
        ) : (
          <>
            <Button
              size="L"
              loading={select.isPending}
              loadingLabel={t("selecting")}
              onClick={() => offer && select.mutate(offer)}
            >
              {t("confirm")}
            </Button>
            <Button size="L" variant="ghost" disabled={select.isPending} onClick={onClose}>
              {tc("cancel")}
            </Button>
          </>
        )
      }
    >
      {offer && e && (
        <>
          <div className="flex items-center gap-3 rounded-md border border-border p-3">
            <Avatar name={e.name} src={e.photo ?? undefined} size="L" />
            <div className="flex min-w-0 flex-1 flex-col items-start gap-1">
              <b className="text-body font-semibold wrap-break-word">{e.name}</b>
              <div className="flex flex-wrap items-center gap-2">
                <TrustBadge level={trustLevelOf(e.trust_level)} userName={e.name} hit="down" showVerifiedLevel />
                {ratingOf(e.rating) !== undefined && (
                  <Rating value={ratingOf(e.rating)!} reviews={e.reviews_count ?? 0} short />
                )}
              </div>
            </div>
            <Price amount={toAmount(offer.price) ?? 0} />
          </div>
          <p className="flex items-start gap-2 text-body">
            <Icon name="map-pin" className="mt-0.5 shrink-0 text-primary" />
            {t("reveal", { name: e.name })}
          </p>
          {select.isError &&
            (conflict ? (
              <Banner tone="danger">{t("conflict")}</Banner>
            ) : (
              <Banner tone="danger">{td("networkError")}</Banner>
            ))}
        </>
      )}
    </Sheet>
  );
}
