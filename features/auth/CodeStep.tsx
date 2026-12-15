"use client";

import { useMutation } from "@tanstack/react-query";
import { useLocale, useTranslations } from "next-intl";
import { useRef, useState } from "react";
import { ApiError } from "@/shared/api/error";
import { OTP_LENGTH } from "@/shared/api/schemas";
import { OtpInput } from "@/shared/forms/OtpInput";
import { FocusLayout } from "@/shared/layout/Layouts";
import { formatPhone } from "@/shared/lib/format";
import { Button } from "@/shared/ui/Button";
import { Banner } from "@/shared/ui/Feedback";
import { useToast } from "@/shared/ui/Toast";
import { requestOtp, verifyOtp } from "./api";
import { OTP_RESEND_SECONDS } from "./config";
import { afterLogin, hardNavigate, withReturnUrl } from "./navigation";
import { setPendingLogin, type PendingLogin } from "./pendingLogin";
import { formatLeft, useCountdown } from "./useCountdown";

type Props = { pending: PendingLogin; returnUrl: string | null; onClose: () => void };

type Problem = "wrongOrExpired" | "tooMany" | "network" | "failed";

/**
 * The backend answers a wrong and an expired code with the same error: HTTP 400 and fields.code
 * (seen live, 2026-11-30). It sends no attempts count, so none is shown.
 */
function problemOf(error: unknown): Problem | null {
  if (!error) return null;
  if (!(error instanceof ApiError)) return "failed";
  if (error.status === 0) return "network";
  if (error.status === 429) return "tooMany";
  return error.status < 500 && "code" in error.fields ? "wrongOrExpired" : "failed";
}

export function CodeStep({ pending, returnUrl, onClose }: Props) {
  const t = useTranslations("auth");
  const locale = useLocale();
  const toast = useToast();
  const [code, setCode] = useState("");
  const left = useCountdown(pending.resendAt);
  // Submits by itself once per code: correcting single digits afterwards must not use up attempts.
  const autoSubmit = useRef(true);

  const verify = useMutation({
    mutationFn: verifyOtp,
    onSuccess: ({ is_new, user }) => {
      const register = is_new || !user.name.trim();
      setPendingLogin(null);
      hardNavigate(
        locale,
        register ? withReturnUrl("/auth/register", returnUrl) : afterLogin(returnUrl),
      );
    },
  });

  const resend = useMutation({
    mutationFn: () => requestOtp(pending.phone),
    onSuccess: () => {
      setCode("");
      verify.reset();
      autoSubmit.current = true;
      setPendingLogin({ ...pending, resendAt: Date.now() + OTP_RESEND_SECONDS * 1000 });
      toast({ kind: "success", text: t("code.resent") });
    },
    onError: (error) => {
      const problem = problemOf(error);
      if (error instanceof ApiError && error.status === 429 && error.retryAfterSec) {
        setPendingLogin({ ...pending, resendAt: Date.now() + error.retryAfterSec * 1000 });
      }
      toast({
        kind: "error",
        text: t(
          problem === "tooMany"
            ? "phone.tooMany"
            : problem === "network"
              ? "network.text"
              : "phone.failedText",
        ),
      });
    },
  });

  // Stays busy after success, until the next page has loaded.
  const busy = verify.isPending || verify.isSuccess;
  const problem = problemOf(verify.error);
  const back = () => setPendingLogin({ ...pending, step: "phone" });

  function submit(value: string) {
    if (busy || resend.isPending || value.length !== OTP_LENGTH) return;
    autoSubmit.current = false;
    verify.mutate({ phone: pending.phone, code: value });
  }

  return (
    <FocusLayout
      step={2}
      total={2}
      narrow
      onClose={onClose}
      onBack={back}
      next={
        <Button
          size="L"
          disabled={code.length !== OTP_LENGTH}
          loading={busy}
          loadingLabel={t("code.verifying")}
          onClick={() => submit(code)}
        >
          {t("code.submit")}
        </Button>
      }
      hideBackButton="mobile"
    >
      <div className="flex flex-col gap-1.5">
        <h1 className="text-h1 font-semibold">{t("code.title")}</h1>
        <p className="text-body text-text-secondary">
          {t.rich("code.text", {
            phone: () => <b className="font-semibold whitespace-nowrap">{formatPhone(pending.phone)}</b>,
          })}
        </p>
        <button
          type="button"
          disabled={busy}
          onClick={back}
          className="-mt-1.5 min-h-11 self-start rounded-[4px] font-semibold text-primary-hover hover:text-primary-strong disabled:text-text-disabled"
        >
          {t("code.changeNumber")}
        </button>
      </div>
      <OtpInput
        length={OTP_LENGTH}
        label={t("code.label")}
        value={code}
        disabled={busy}
        onValueChange={(next) => {
          if (next === "") autoSubmit.current = true;
          if (verify.isError) verify.reset();
          setCode(next);
        }}
        onComplete={(value) => {
          if (autoSubmit.current) submit(value);
        }}
        error={
          problem === "wrongOrExpired"
            ? t("code.wrongOrExpired")
            : problem === "tooMany"
              ? t("code.tooMany")
              : undefined
        }
        hint={left > 0 ? t("code.resendIn", { time: formatLeft(left) }) : undefined}
      />
      {(problem === "network" || problem === "failed") && (
        <Banner tone="danger" title={t(problem === "network" ? "network.title" : "code.failedTitle")}>
          {t(problem === "network" ? "network.text" : "code.failedText")}
        </Banner>
      )}
      <Button
        variant="ghost"
        // Board M01: plain text while waiting, a ghost button once a new code can be requested.
        icon={left > 0 ? undefined : "refresh-cw"}
        className={left > 0 ? "-ml-4 self-start" : "self-start"}
        disabled={left > 0 || busy}
        loading={resend.isPending}
        onClick={() => resend.mutate()}
      >
        {t("code.resend")}
      </Button>
    </FocusLayout>
  );
}
