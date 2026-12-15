"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { meQuery, RequireUser } from "@/features/auth";
import { districtsQuery } from "@/features/onboarding/api";
import { myTasksQuery } from "@/features/tasks/api";
import { creationFailure, photoProblem } from "@/features/tasks/newTask";
import type { AppLocale } from "@/i18n/routing";
import { Link, useRouter } from "@/i18n/navigation";
import { ApiError } from "@/shared/api/error";
import { DistrictSelect } from "@/shared/forms/DistrictSelect";
import { PhoneField } from "@/shared/forms/PhoneField";
import { PhotoUploader } from "@/shared/forms/PhotoUploader";
import { PriceField } from "@/shared/forms/PriceField";
import { FocusLayout } from "@/shared/layout/Layouts";
import { formatRelativeTime } from "@/shared/lib/format";
import { Button } from "@/shared/ui/Button";
import { Banner } from "@/shared/ui/Feedback";
import { Icon, type IconName } from "@/shared/ui/icons";
import { TextField, Textarea } from "@/shared/ui/TextField";
import { useToast } from "@/shared/ui/Toast";
import { createDelivery } from "./api";
import {
  ADDRESS_MAX,
  DELIVERY_FIELDS,
  DESCRIPTION_MAX,
  deliveryServerErrors,
  emptyDeliveryDraft,
  NAME_MAX,
  toDeliveryForm,
  validateDelivery,
  type DeliveryDraft,
  type DeliveryField,
} from "./newDelivery";

/**
 * `/deliveries/new` (M04 delivery): one form, POST /deliveries, then the task it created.
 * Never sent twice on its own: after a failure without a clear answer the user checks their
 * tasks first, and only then may send again.
 */
export function CreateDeliveryScreen() {
  return <RequireUser>{() => <DeliveryForm />}</RequireUser>;
}

function Section({ icon, title, children }: { icon: IconName; title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-4">
      <h2 className="flex items-center gap-2 pt-2 text-h3 font-semibold">
        <Icon name={icon} size={20} className="shrink-0 text-primary-strong" />
        {title}
      </h2>
      {children}
    </section>
  );
}

function DeliveryForm() {
  const t = useTranslations("delivery.create");
  const tt = useTranslations("tasks.create");
  const td = useTranslations("tasks.detail");
  const router = useRouter();
  const locale = useLocale() as AppLocale;
  const client = useQueryClient();
  const toast = useToast();
  const districts = useQuery(districtsQuery(locale));

  const [draft, setDraft] = useState<DeliveryDraft>(emptyDeliveryDraft);
  const [photoSrc, setPhotoSrc] = useState<string | null>(null);
  const [photoNote, setPhotoNote] = useState<string | null>(null);
  const [tried, setTried] = useState(false);
  const [serverErrors, setServerErrors] = useState<Partial<Record<DeliveryField, string>>>({});
  /** No clear answer: the delivery may exist. `checked` once the user looked at their tasks. */
  const [unknown, setUnknown] = useState<{ checked: boolean } | null>(null);
  const [done, setDone] = useState(false);
  /** Two quick clicks land before React re-renders: this blocks the second POST at once. */
  const sending = useRef(false);

  useEffect(() => () => void (photoSrc && URL.revokeObjectURL(photoSrc)), [photoSrc]);

  const update = (patch: Partial<DeliveryDraft>, field?: DeliveryField) => {
    setDraft((d) => ({ ...d, ...patch }));
    if (field) {
      setServerErrors((e) => {
        const next = { ...e };
        delete next[field];
        return next;
      });
    }
  };

  const send = useMutation({
    // Never retried (QueryProvider: mutations retry false).
    mutationFn: (form: FormData) => createDelivery(form),
    onSuccess: (delivery) => {
      setDone(true);
      setUnknown(null);
      void client.invalidateQueries({ queryKey: ["tasks"] });
      void client.invalidateQueries({ queryKey: meQuery.queryKey });
      toast({ kind: "success", text: t("created") });
      router.replace(`/deliveries/${delivery.id}`);
    },
    onError: (error) => {
      sending.current = false;
      const status = error instanceof ApiError ? error.status : null;
      if (creationFailure(status) === "unknown") {
        setUnknown({ checked: false });
        // The warning sits at the top of the form.
        window.scrollTo({ top: 0, behavior: "smooth" });
        return;
      }
      setUnknown(null);
      if (error instanceof ApiError) {
        const next = deliveryServerErrors(error.fields);
        setServerErrors(next);
        if (Object.keys(next).length) window.scrollTo({ top: 0, behavior: "smooth" });
      }
    },
  });

  // Reading the user's own tasks is safe to repeat; it is the only way to settle an unknown outcome.
  const check = useMutation({
    mutationFn: () => client.fetchQuery(myTasksQuery(locale)),
    onSuccess: () => setUnknown({ checked: true }),
  });
  const mine = check.data
    ? [...check.data.results]
        .filter((x) => x.type === "delivery")
        .sort((a, b) => b.created_at.localeCompare(a.created_at))
        .slice(0, 5)
    : null;

  const busy = send.isPending;
  const locked = busy || done;
  const mustCheck = !!unknown && !unknown.checked;
  const dirty =
    !done &&
    (!!draft.description.trim() ||
      draft.fromDistrict !== null ||
      !!draft.fromAddress.trim() ||
      !!draft.toAddress.trim() ||
      !!draft.recipientName.trim() ||
      !!draft.recipientPhone ||
      draft.declaredValue !== null ||
      draft.photo !== null);

  const errors = tried ? validateDelivery(draft) : {};
  const message = (field: DeliveryField): string | undefined => {
    if (serverErrors[field]) return serverErrors[field];
    const e = errors[field];
    if (!e) return undefined;
    if (field === "recipient_phone" && e === "invalid") return t("phoneInvalid");
    if (field === "budget" || field === "declared_value") return e === "required" ? t("required") : t("amountInvalid");
    return t("required");
  };
  const count = DELIVERY_FIELDS.filter((f) => message(f)).length;

  const submit = () => {
    if (sending.current || locked || mustCheck) return;
    setTried(true);
    if (Object.keys(validateDelivery(draft)).length || Object.keys(serverErrors).length) {
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }
    sending.current = true;
    send.mutate(toDeliveryForm(draft));
  };

  const refusal = send.isError && !unknown && !Object.keys(serverErrors).length;

  return (
    <FocusLayout
      title={t("title")}
      onClose={() => router.push("/tasks/new")}
      dirty={dirty}
      locked={busy}
      hideBackButton={unknown ? "mobile" : undefined}
      next={
        mustCheck ? (
          <Button type="button" size="L" icon="search" loading={check.isPending} onClick={() => check.mutate()}>
            {tt("checkMine")}
          </Button>
        ) : (
          <Button
            type="button"
            size="L"
            loading={busy}
            loadingLabel={t("sending")}
            disabled={done}
            onClick={submit}
          >
            {unknown ? t("sendAgain") : t("send")}
          </Button>
        )
      }
    >
      <h1 className="text-h1 font-semibold">{t("title")}</h1>
      {unknown && (
        <Banner tone="warning" title={t("unknownTitle")}>
          {t("unknownText")}
        </Banner>
      )}
      {check.isError && <Banner tone="danger">{tt("mineError")}</Banner>}
      {mine && (
        <section aria-labelledby="mine-title" className="flex flex-col gap-2">
          <h2 id="mine-title" className="text-h3 font-semibold">
            {t("mineTitle")}
          </h2>
          {mine.length ? (
            <ul className="flex flex-col gap-2">
              {mine.map((task) => (
                <li key={task.id}>
                  <Link
                    href={`/tasks/${task.id}`}
                    className="flex flex-col gap-0.5 rounded-md border border-border p-3 hover:bg-surface-alt"
                  >
                    <span className="line-clamp-2 text-body wrap-break-word">{task.description}</span>
                    <span className="text-[13px] text-text-secondary tabular-nums">
                      {td("number", { id: task.id })} · {formatRelativeTime(task.created_at, locale)}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-text-secondary">{t("mineEmpty")}</p>
          )}
        </section>
      )}
      {refusal && <Banner tone="danger">{t("refused")}</Banner>}
      {count > 0 && <Banner tone="danger">{tt("errorsCount", { count })}</Banner>}

      <Section icon="package" title={t("cargoTitle")}>
        <Textarea
          label={t("description")}
          helper={t("descriptionHelper")}
          value={draft.description}
          onChange={(e) => update({ description: e.target.value }, "description")}
          maxLength={DESCRIPTION_MAX}
          showCounter
          rows={3}
          disabled={locked}
          error={message("description")}
        />
        <div className="flex flex-col gap-1.5">
          <PhotoUploader
            label={t("photo")}
            labelNote={null}
            max={1}
            photos={photoSrc ? [{ id: "cargo", status: "done", src: photoSrc }] : []}
            onAdd={(files) => {
              const file = files[0];
              if (!file || locked) return;
              const problem = photoProblem(file);
              setPhotoNote(problem === "tooBig" ? tt("photoTooBig", { count: 1 }) : problem ? tt("photoNotImage") : null);
              if (problem) return;
              setPhotoSrc(URL.createObjectURL(file));
              update({ photo: file }, "cargo_photo");
            }}
            onRemove={() => {
              if (locked) return;
              setPhotoSrc(null);
              update({ photo: null }, "cargo_photo");
            }}
            onRetry={() => {}}
          />
          {(photoNote || message("cargo_photo")) && (
            <p role="alert" className="text-sm text-danger-strong">
              {photoNote ?? message("cargo_photo")}
            </p>
          )}
        </div>
        <PriceField
          label={t("declaredValue")}
          helper={t("declaredValueHelper")}
          value={draft.declaredValue}
          onValueChange={(v) => update({ declaredValue: v }, "declared_value")}
          disabled={locked}
          error={message("declared_value")}
        />
      </Section>

      <Section icon="circle-dot" title={t("fromTitle")}>
        <DistrictSelect
          label={t("district")}
          options={(districts.data ?? []).map((d) => ({ id: String(d.id), name: d.name }))}
          value={draft.fromDistrict === null ? null : String(draft.fromDistrict)}
          onValueChange={(id) => update({ fromDistrict: Number(id) }, "from_district")}
          error={message("from_district")}
        />
        <TextField
          label={t("address")}
          value={draft.fromAddress}
          onChange={(e) => update({ fromAddress: e.target.value }, "from_address")}
          maxLength={ADDRESS_MAX}
          autoComplete="street-address"
          disabled={locked}
          error={message("from_address")}
        />
      </Section>

      <Section icon="map-pin" title={t("toTitle")}>
        <TextField
          label={t("address")}
          value={draft.toAddress}
          onChange={(e) => update({ toAddress: e.target.value }, "to_address")}
          maxLength={ADDRESS_MAX}
          disabled={locked}
          error={message("to_address")}
        />
      </Section>

      <Section icon="user" title={t("recipientTitle")}>
        <TextField
          label={t("recipientName")}
          value={draft.recipientName}
          onChange={(e) => update({ recipientName: e.target.value }, "recipient_name")}
          maxLength={NAME_MAX}
          autoComplete="off"
          disabled={locked}
          error={message("recipient_name")}
        />
        <PhoneField
          label={t("recipientPhone")}
          value={draft.recipientPhone}
          onValueChange={(v) => update({ recipientPhone: v }, "recipient_phone")}
          disabled={locked}
          error={message("recipient_phone")}
        />
      </Section>

      <Section icon="wallet" title={t("priceTitle")}>
        <PriceField
          label={t("budget")}
          helper={t("budgetHelper")}
          value={draft.budget}
          onValueChange={(v) => update({ budget: v }, "budget")}
          disabled={locked}
          error={message("budget")}
        />
      </Section>
    </FocusLayout>
  );
}
