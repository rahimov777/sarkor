"use client";

import { useMutation } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { ApiError } from "@/shared/api/error";
import { PhoneField } from "@/shared/forms/PhoneField";
import { FocusLayout } from "@/shared/layout/Layouts";
import { phoneDigits } from "@/shared/lib/format";
import { Button } from "@/shared/ui/Button";
import { Banner } from "@/shared/ui/Feedback";
import { TextLink } from "@/shared/ui/TextLink";
import { requestOtp } from "./api";
import { OTP_RESEND_SECONDS } from "./config";
import { setPendingLogin, type PendingLogin } from "./pendingLogin";
import { formatLeft, useCountdown } from "./useCountdown";

const FORM = "login-phone";

type Props = { pending: PendingLogin | null; onClose: () => void };

export function PhoneStep({ pending, onClose }: Props) {
  const t = useTranslations("auth");
  const [digits, setDigits] = useState(
    pending ? phoneDigits(pending.phone) : "",
  );
  const [invalid, setInvalid] = useState(false);
  const [blockedUntil, setBlockedUntil] = useState(0);
  const blocked = useCountdown(blockedUntil);

  const send = useMutation({
    mutationFn: requestOtp,
    onSuccess: (_, phone) =>
      setPendingLogin({
        step: "code",
        phone,
        resendAt: Date.now() + OTP_RESEND_SECONDS * 1000,
      }),
    onError: (error) => {
      if (!(error instanceof ApiError)) return;
      if (error.status === 429 && error.retryAfterSec) {
        setBlockedUntil(Date.now() + error.retryAfterSec * 1000);
      }
    },
  });

  const status =
    send.error instanceof ApiError ? send.error.status : send.error ? -1 : null;
  const phoneRefused =
    send.error instanceof ApiError && "phone" in send.error.fields;
  // The wait is over: the old "too many requests" note no longer applies.
  const tooMany = status === 429 && (blockedUntil === 0 || blocked > 0);

  function submit() {
    if (send.isPending || blocked > 0) return;
    if (digits.length !== 9) {
      setInvalid(true);
      return;
    }
    const phone = `+992${digits}`;
    // "Change number" and back to the same number: the code that was sent is still the one to enter.
    if (pending?.phone === phone && pending.resendAt > Date.now()) {
      setPendingLogin({ ...pending, step: "code" });
      return;
    }
    send.mutate(phone);
  }

  const failed = status !== null && status !== 429 && !phoneRefused;

  return (
    <FocusLayout
      step={1}
      total={2}
      narrow
      onClose={onClose}
      next={
        <Button
          type="submit"
          form={FORM}
          size="L"
          icon={failed ? "refresh-cw" : undefined}
          disabled={blocked > 0}
          loading={send.isPending}
          loadingLabel={t("phone.sending")}
        >
          {blocked > 0
            ? t("phone.codeAfter", { time: formatLeft(blocked) })
            : t(failed ? "phone.tryAgain" : "phone.submit")}
        </Button>
      }
    >
      <div className="flex flex-col gap-1.5">
        <h1 className="text-h1 font-semibold">{t("phone.title")}</h1>
        <p className="text-body text-text-secondary">{t("phone.text")}</p>
      </div>
      <form
        id={FORM}
        noValidate
        className="flex flex-col gap-4"
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
      >
        <PhoneField
          value={digits}
          onValueChange={(next) => {
            setDigits(next);
            setInvalid(false);
            if (send.isError) send.reset();
          }}
          helper={t("phone.helper")}
          error={
            invalid
              ? t("phone.invalid")
              : phoneRefused
                ? t("phone.refused")
                : undefined
          }
          disabled={send.isPending}
        />
      </form>
      {tooMany && (
        <Banner tone="warning" title={t("phone.tooManyTitle")}>
          {blocked > 0
            ? t("phone.tooManyTimed", { time: formatLeft(blocked) })
            : t("phone.tooMany")}
        </Banner>
      )}
      {failed && (
        <Banner
          tone="danger"
          title={t(status === 0 ? "network.title" : "phone.failedTitle")}
        >
          {t(status === 0 ? "network.text" : "phone.failedText")}
        </Banner>
      )}
      <p className="text-sm text-text-secondary">
        {t.rich("phone.consent", {
          terms: (text) => <TextLink href="/legal/terms">{text}</TextLink>,
          privacy: (text) => <TextLink href="/legal/privacy">{text}</TextLink>,
        })}
      </p>
    </FocusLayout>
  );
}
