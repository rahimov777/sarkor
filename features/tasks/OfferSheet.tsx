"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";
import { ApiError } from "@/shared/api/error";
import type { Task } from "@/shared/api/marketplace";
import { PriceField } from "@/shared/forms/PriceField";
import { Button } from "@/shared/ui/Button";
import { Price } from "@/shared/ui/Display";
import { Banner } from "@/shared/ui/Feedback";
import { Sheet } from "@/shared/ui/Sheet";
import { Textarea } from "@/shared/ui/TextField";
import { useToast } from "@/shared/ui/Toast";
import { sendOffer, taskQuery } from "./api";

const COMMENT_MAX = 500;

/**
 * M06 / D06: the provider's offer. The contract takes a price and an optional comment only;
 * the board's "when can you start" field has no API field, so it is left out.
 * There is no edit endpoint (confirmed): a sent offer can only be withdrawn.
 */
export function OfferSheet({
  task,
  open,
  onOpenChange,
}: {
  task: Task;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const t = useTranslations("tasks.offer");
  const td = useTranslations("tasks.detail");
  const locale = useLocale();
  const client = useQueryClient();
  const toast = useToast();
  const [price, setPrice] = useState<number | null>(null);
  const [comment, setComment] = useState("");
  const [tried, setTried] = useState(false);

  const send = useMutation({
    mutationFn: () =>
      sendOffer(task.id, {
        price: String(price),
        ...(comment.trim() ? { comment: comment.trim() } : {}),
      }),
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: ["tasks", "offers", locale, task.id] });
      void client.invalidateQueries({ queryKey: taskQuery(locale, task.id).queryKey });
      void client.invalidateQueries({ queryKey: ["tasks", "feed"] });
      onOpenChange(false);
      toast({ kind: "success", text: td("offerSent") });
    },
  });

  const error = send.error instanceof ApiError ? send.error : null;
  const fields = error?.fields ?? {};
  const priceMissing = tried && (price === null || price <= 0);
  const priceError = priceMissing ? t("priceRequired") : fields.price?.[0];
  const commentError = fields.comment?.[0];
  // 4xx without a field to point at: the task closed, or an offer already exists (confirmed rule).
  const refused =
    !!error && error.status >= 400 && error.status < 500 && error.status !== 401 && !fields.price && !fields.comment;
  const network = send.isError && !error ? true : !!error && error.status >= 500;

  const submit = () => {
    setTried(true);
    if (price === null || price <= 0) return;
    send.mutate();
  };

  return (
    <Sheet
      open={open}
      onOpenChange={(next) => !send.isPending && onOpenChange(next)}
      title={t("title")}
      footer={
        <div className="flex items-center gap-3 lg:w-full lg:justify-between">
          <div className="flex flex-none flex-col">
            <span className="text-[13px] leading-4 text-text-secondary">{t("price")}</span>
            {price ? <Price amount={price} size="S" /> : <b className="text-[16px] leading-5">—</b>}
          </div>
          <Button
            size="L"
            className="min-w-0 flex-1 lg:flex-none"
            icon={network ? "refresh-cw" : "send"}
            loading={send.isPending}
            onClick={submit}
          >
            {network ? t("resend") : t("send")}
          </Button>
        </div>
      }
    >
      {network && <Banner tone="danger">{t("networkError")}</Banner>}
      {refused && <Banner tone="danger">{t("refused")}</Banner>}
      <PriceField
        label={t("price")}
        helper={t("priceHelper")}
        value={price}
        onValueChange={setPrice}
        error={priceError}
      />
      <Textarea
        label={t("message")}
        helper={t("privacy")}
        value={comment}
        onChange={(e) => setComment(e.target.value)}
        maxLength={COMMENT_MAX}
        showCounter
        error={commentError}
      />
    </Sheet>
  );
}
