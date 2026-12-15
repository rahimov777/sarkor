"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { RequireUser, useLogout, viewerOf } from "@/features/auth";
import { taskQuery } from "@/features/tasks/api";
import { photoProblem } from "@/features/tasks/newTask";
import { roleOf } from "@/features/tasks/rules";
import type { AppLocale } from "@/i18n/routing";
import { ApiError } from "@/shared/api/error";
import type { Delivery } from "@/shared/api/marketplace";
import { OtpInput } from "@/shared/forms/OtpInput";
import { PhotoUploader } from "@/shared/forms/PhotoUploader";
import { AppLayout } from "@/shared/layout/Layouts";
import { AppBar } from "@/shared/layout/MobileBars";
import { PageContainer } from "@/shared/layout/PageParts";
import { formatDayMonth, formatPhone, formatTime } from "@/shared/lib/format";
import { StatusBadge } from "@/shared/ui/Badge";
import { Button, ButtonLink } from "@/shared/ui/Button";
import { cardClass } from "@/shared/ui/Cards";
import { Price } from "@/shared/ui/Display";
import { Banner, ErrorState } from "@/shared/ui/Feedback";
import { Icon, type IconName } from "@/shared/ui/icons";
import { ListRowsSkeleton } from "@/shared/ui/Skeletons";
import { useToast } from "@/shared/ui/Toast";
import { deliveryQuery, submitDeliveryCode } from "./api";
import { codeStep, type CodeStep } from "./deliveryRules";

/**
 * `/deliveries/{id}` (M05 delivery): what GET /deliveries/{id} returns, and for the selected
 * courier the confirmed code steps: pickup while `assigned`, handover while `in_progress`.
 * Roles come from the delivery's task (GET /tasks/{task_id}), never from the delivery itself.
 */
export function DeliveryScreen({ id }: { id: number }) {
  const t = useTranslations("delivery.detail");
  const logout = useLogout();
  return (
    <RequireUser>
      {(me) => (
        <AppLayout
          viewer={viewerOf(me)}
          active={me.is_executor && !me.is_customer ? "myJobs" : "myTasks"}
          bar={<AppBar title={t("title")} backHref="/dashboard" />}
          onLogout={() => logout.mutate()}
        >
          <Body id={id} meId={me.id} />
        </AppLayout>
      )}
    </RequireUser>
  );
}

function Body({ id, meId }: { id: number; meId: number }) {
  const t = useTranslations("delivery.detail");
  const locale = useLocale() as AppLocale;
  const delivery = useQuery(deliveryQuery(id));
  const task = useQuery({ ...taskQuery(locale, delivery.data?.task_id ?? 0), enabled: !!delivery.data });

  if (delivery.isPending) {
    return (
      <PageContainer className="max-w-[720px]">
        <div role="status" aria-label={t("loading")} className={cardClass}>
          <ListRowsSkeleton rows={4} />
        </div>
      </PageContainer>
    );
  }
  if (!delivery.data) {
    const status = delivery.error instanceof ApiError ? delivery.error.status : null;
    return (
      <PageContainer className="max-w-[720px]">
        <ErrorState
          title={status === 404 || status === 403 ? t("unavailableTitle") : t("errorTitle")}
          text={status === 404 || status === 403 ? t("unavailableText") : t("errorText")}
          action={
            status === 404 || status === 403 ? (
              <ButtonLink href="/dashboard" variant="secondary">
                {t("toHome")}
              </ButtonLink>
            ) : (
              <Button icon="refresh-cw" loading={delivery.isRefetching} onClick={() => delivery.refetch()}>
                {t("retry")}
              </Button>
            )
          }
        />
      </PageContainer>
    );
  }
  const d = delivery.data;
  const role = task.data ? roleOf(task.data, { id: meId }) : null;
  const step = role === "assignee" ? codeStep(d.status) : null;

  return (
    <PageContainer className="max-w-[720px]">
      <header className="flex flex-col gap-2">
        <div className="flex flex-wrap items-center gap-2">
          {task.data?.status && <StatusBadge status={task.data.status} />}
          <span className="text-[13px] text-text-secondary tabular-nums">{t("number", { id: d.id })}</span>
        </div>
        <h1 className="text-h1 font-semibold wrap-break-word lg:text-h1-lg">
          {task.data?.description ?? t("title")}
        </h1>
      </header>

      <Route d={d} />

      {step && <CodeCard key={`${d.id}-${step}`} delivery={d} step={step} />}

      <section className={cardClass} aria-labelledby="cargo-title">
        <h2 id="cargo-title" className="text-h3 font-semibold">
          {t("cargoTitle")}
        </h2>
        <div className="flex gap-4">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={d.cargo_photo}
            alt={t("cargoPhoto")}
            className="size-24 shrink-0 rounded-md border border-border object-cover"
          />
          <dl className="grid min-w-0 flex-1 gap-2 text-body">
            <div>
              <dt className="text-[13px] text-text-secondary">{t("declaredValue")}</dt>
              <dd>
                <Price amount={Number(d.declared_value)} />
              </dd>
            </div>
            <div>
              <dt className="text-[13px] text-text-secondary">{t("recipient")}</dt>
              <dd className="wrap-break-word">
                {d.recipient_name}
                <span className="block text-sm text-text-secondary tabular-nums">{formatPhone(d.recipient_phone)}</span>
              </dd>
            </div>
          </dl>
        </div>
      </section>

      <Timeline d={d} />

      <ButtonLink href={`/tasks/${d.task_id}`} variant="secondary" icon="clipboard-list" className="self-start">
        {t("toTask")}
      </ButtonLink>
    </PageContainer>
  );
}

function Route({ d }: { d: Delivery }) {
  const t = useTranslations("delivery.detail");
  const stop = (icon: IconName, label: string, address: string) => (
    <li className="relative flex gap-3">
      <span className="z-10 flex size-9 shrink-0 items-center justify-center rounded-full bg-primary-subtle text-primary-strong">
        <Icon name={icon} size={18} />
      </span>
      <div className="flex min-w-0 flex-col pt-1">
        <span className="text-[13px] text-text-secondary">{label}</span>
        <span className="text-body font-semibold wrap-break-word">{address}</span>
      </div>
    </li>
  );
  return (
    <section className={cardClass} aria-label={t("routeTitle")}>
      <ol className="relative flex flex-col gap-5 before:absolute before:top-9 before:bottom-9 before:left-[17px] before:w-0.5 before:bg-border">
        {stop("circle-dot", t("from"), d.from_address)}
        {stop("map-pin", t("to"), d.to_address)}
      </ol>
    </section>
  );
}

function Timeline({ d }: { d: Delivery }) {
  const t = useTranslations("delivery.detail");
  const at = (iso: string) => `${formatDayMonth(iso)}, ${formatTime(iso)}`;
  const rows: { done: boolean; label: string; when?: string }[] = [
    { done: !!d.picked_up_at, label: t("pickedUp"), when: d.picked_up_at ?? undefined },
    { done: !!d.delivered_at, label: t("delivered"), when: d.delivered_at ?? undefined },
  ];
  return (
    <section className={cardClass} aria-labelledby="timeline-title">
      <h2 id="timeline-title" className="text-h3 font-semibold">
        {t("timelineTitle")}
      </h2>
      <ul className="flex flex-col gap-3">
        {rows.map((r) => (
          <li key={r.label} className="flex items-center gap-3">
            <Icon
              name={r.done ? "check-circle" : "circle-dot"}
              size={20}
              className={r.done ? "text-success-strong" : "text-text-disabled"}
            />
            <span className={r.done ? "text-body font-semibold" : "text-body text-text-secondary"}>{r.label}</span>
            {r.when && <span className="ml-auto text-sm text-text-secondary tabular-nums">{at(r.when)}</span>}
          </li>
        ))}
      </ul>
    </section>
  );
}

/** The courier's code step: 4 digits from the sender (pickup) or the recipient (handover), and a photo. */
function CodeCard({ delivery, step }: { delivery: Delivery; step: CodeStep }) {
  const t = useTranslations("delivery.detail");
  const tt = useTranslations("tasks.create");
  const client = useQueryClient();
  const toast = useToast();
  const [code, setCode] = useState("");
  const [photo, setPhoto] = useState<File | null>(null);
  const [src, setSrc] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const [locked, setLocked] = useState(false);
  const [tried, setTried] = useState(false);

  useEffect(() => () => void (src && URL.revokeObjectURL(src)), [src]);

  const submit = useMutation({
    // Never retried: a code attempt counts against the limit.
    mutationFn: () => submitDeliveryCode(delivery.id, step, code, photo!),
    onSuccess: (next) => {
      client.setQueryData(deliveryQuery(delivery.id).queryKey, next);
      void client.invalidateQueries({ queryKey: ["tasks"] });
      toast({ kind: "success", text: step === "pickup" ? t("pickupDone") : t("handoverDone") });
    },
    onError: (error) => {
      if (error instanceof ApiError && error.status === 409) {
        // Confirmed: after the 5th wrong code the step answers 409 wrong_status.
        setLocked(true);
        void client.invalidateQueries({ queryKey: deliveryQuery(delivery.id).queryKey });
      }
      setCode("");
    },
  });
  const error = submit.error instanceof ApiError ? submit.error : null;
  const codeError = locked
    ? t("locked")
    : error?.fields.code?.[0]
      ? t("wrongCode")
      : tried && code.length !== 4
        ? t("codeRequired")
        : undefined;
  const unclear = submit.isError && !(error && error.status >= 400 && error.status < 500);

  return (
    <section className={`${cardClass} border-primary/40 ring-1 ring-primary/20`} aria-labelledby="code-title">
      <div className="flex items-start gap-3">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-primary text-white">
          <Icon name={step === "pickup" ? "package" : "check-circle"} size={20} />
        </span>
        <div className="flex flex-col gap-0.5">
          <h2 id="code-title" className="text-h3 font-semibold">
            {step === "pickup" ? t("pickupTitle") : t("handoverTitle")}
          </h2>
          <p className="text-sm text-text-secondary">{step === "pickup" ? t("pickupText") : t("handoverText")}</p>
        </div>
      </div>
      {unclear && <Banner tone="warning">{t("unclear")}</Banner>}
      <OtpInput
        label={step === "pickup" ? t("pickupCode") : t("handoverCode")}
        value={code}
        onValueChange={setCode}
        error={codeError}
        locked={locked}
        disabled={submit.isPending}
      />
      <PhotoUploader
        label={t("photo")}
        labelNote={null}
        max={1}
        photos={src ? [{ id: "proof", status: "done", src }] : []}
        onAdd={(files) => {
          const file = files[0];
          if (!file) return;
          const problem = photoProblem(file);
          setNote(problem === "tooBig" ? tt("photoTooBig", { count: 1 }) : problem ? tt("photoNotImage") : null);
          if (problem) return;
          setSrc(URL.createObjectURL(file));
          setPhoto(file);
        }}
        onRemove={() => {
          setSrc(null);
          setPhoto(null);
        }}
        onRetry={() => {}}
      />
      {(note || (tried && !photo)) && (
        <p role="alert" className="-mt-2 text-sm text-danger-strong">
          {note ?? t("photoRequired")}
        </p>
      )}
      <Button
        size="L"
        loading={submit.isPending}
        disabled={locked}
        onClick={() => {
          setTried(true);
          if (code.length !== 4 || !photo || submit.isPending) return;
          submit.mutate();
        }}
      >
        {step === "pickup" ? t("pickupAction") : t("handoverAction")}
      </Button>
    </section>
  );
}
