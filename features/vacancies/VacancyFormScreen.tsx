"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useLocale, useTranslations } from "next-intl";
import { useRef, useState } from "react";
import { RequireUser } from "@/features/auth";
import { districtsQuery } from "@/features/onboarding/api";
import { Link, useRouter } from "@/i18n/navigation";
import type { AppLocale } from "@/i18n/routing";
import { ApiError } from "@/shared/api/error";
import { toAmount, type Vacancy } from "@/shared/api/marketplace";
import { DistrictSelect } from "@/shared/forms/DistrictSelect";
import { PriceField } from "@/shared/forms/PriceField";
import { FocusLayout } from "@/shared/layout/Layouts";
import { formatRelativeTime } from "@/shared/lib/format";
import { Button } from "@/shared/ui/Button";
import { RadioCard } from "@/shared/ui/Choice";
import { FilterChip } from "@/shared/ui/Display";
import { Banner, ErrorState } from "@/shared/ui/Feedback";
import { VacancyCardSkeleton } from "@/shared/ui/Skeletons";
import { TextField, Textarea } from "@/shared/ui/TextField";
import { useToast } from "@/shared/ui/Toast";
import {
  createVacancy,
  myVacanciesQuery,
  templatesQuery,
  updateVacancy,
  vacancyQuery,
  type VacancyBody,
} from "./api";
import { DESCRIPTION_MAX, isRefusal, REQUIREMENTS_MAX, SCHEDULES, TITLE_MAX, vacancyName, type Schedule } from "./view";

type Draft = {
  template: number | null;
  title: string;
  district: string | null;
  schedule: Schedule | null;
  salary: number | null;
  description: string;
  requirements: string;
};
const FIELDS = ["template", "title", "district_id", "schedule", "salary", "description", "requirements"] as const;
type Field = (typeof FIELDS)[number];

const empty: Draft = { template: null, title: "", district: null, schedule: null, salary: null, description: "", requirements: "" };

const fromVacancy = (v: Vacancy): Draft => ({
  template: v.template ?? null,
  title: v.title ?? "",
  district: String(v.district.id),
  schedule: v.schedule,
  salary: toAmount(v.salary),
  description: v.description ?? "",
  requirements: v.requirements ?? "",
});

/** Required by the contract: district and schedule. A position needs a template or a title. */
function validate(d: Draft): Partial<Record<Field, "required" | "titleOrTemplate">> {
  const out: Partial<Record<Field, "required" | "titleOrTemplate">> = {};
  if (!d.district) out.district_id = "required";
  if (!d.schedule) out.schedule = "required";
  if (d.template === null && !d.title.trim()) out.title = "titleOrTemplate";
  return out;
}

function toBody(d: Draft): VacancyBody {
  const title = d.title.trim();
  return {
    template: d.template,
    ...(title ? { title } : {}),
    salary: d.salary === null ? null : String(d.salary),
    district_id: Number(d.district),
    schedule: d.schedule!,
    description: d.description.trim(),
    requirements: d.requirements.trim(),
  };
}

/** `/vacancies/new` (POST /vacancies) and `/vacancies/{id}/edit` (PATCH /vacancies/{id}). */
export function VacancyFormScreen({ id }: { id?: number }) {
  return <RequireUser>{() => (id === undefined ? <Form /> : <EditLoader id={id} />)}</RequireUser>;
}

function EditLoader({ id }: { id: number }) {
  const t = useTranslations("vacancies.form");
  const tv = useTranslations("vacancies");
  const locale = useLocale() as AppLocale;
  const router = useRouter();
  const vacancy = useQuery(vacancyQuery(locale, id));
  if (vacancy.data) return <Form vacancy={vacancy.data} />;
  return (
    <FocusLayout title={t("editTitle")} onClose={() => router.push(`/vacancies/${id}`)} next={null}>
      {vacancy.isPending ? (
        <VacancyCardSkeleton />
      ) : (
        <ErrorState
          title={t("loadError")}
          text={tv("list.errorText")}
          action={
            <Button icon="refresh-cw" loading={vacancy.isRefetching} onClick={() => vacancy.refetch()}>
              {tv("list.retry")}
            </Button>
          }
        />
      )}
    </FocusLayout>
  );
}

function Form({ vacancy }: { vacancy?: Vacancy }) {
  const t = useTranslations("vacancies.form");
  const tv = useTranslations("vacancies");
  const locale = useLocale() as AppLocale;
  const router = useRouter();
  const client = useQueryClient();
  const toast = useToast();
  const editing = !!vacancy;
  const initial = vacancy ? fromVacancy(vacancy) : empty;
  const [draft, setDraft] = useState<Draft>(initial);
  const [tried, setTried] = useState(false);
  const [serverErrors, setServerErrors] = useState<Partial<Record<Field, string>>>({});
  const [unknown, setUnknown] = useState<{ checked: boolean } | null>(null);
  const [done, setDone] = useState(false);
  const sending = useRef(false);
  const templates = useQuery(templatesQuery(locale));
  const districts = useQuery(districtsQuery(locale));

  const send = useMutation({
    mutationFn: (body: VacancyBody) => (vacancy ? updateVacancy(vacancy.id, body) : createVacancy(body)),
    onSuccess: (saved) => {
      setDone(true);
      client.setQueryData(vacancyQuery(locale, saved.id).queryKey, saved);
      void client.invalidateQueries({ queryKey: ["vacancies", "my"] });
      void client.invalidateQueries({ queryKey: ["vacancies", "list"] });
      toast({ kind: "success", text: editing ? t("saved") : t("created") });
      router.replace(`/vacancies/${saved.id}`);
    },
    onError: (error) => {
      const status = error instanceof ApiError ? error.status : undefined;
      if (!isRefusal(status)) {
        // Creating is not repeated blindly; an edit sends the same values, so it may be resent.
        if (!editing) setUnknown({ checked: false });
      } else if (error instanceof ApiError) {
        const next: Partial<Record<Field, string>> = {};
        for (const key of FIELDS) {
          const first = error.fields[key]?.[0];
          if (first) next[key] = first;
        }
        setServerErrors(next);
      }
      window.scrollTo({ top: 0, behavior: "smooth" });
    },
    onSettled: () => {
      sending.current = false;
    },
  });
  const check = useMutation({
    mutationFn: () => client.fetchQuery({ ...myVacanciesQuery(locale), staleTime: 0 }),
    onSuccess: () => setUnknown({ checked: true }),
  });
  const recent = check.data
    ? [...check.data].sort((a, b) => b.created_at.localeCompare(a.created_at)).slice(0, 3)
    : null;

  const update = (patch: Partial<Draft>, field: Field) => {
    setDraft((d) => ({ ...d, ...patch }));
    setServerErrors((e) => {
      if (!e[field] && !(field === "template" && e.title)) return e;
      const next = { ...e };
      delete next[field];
      if (field === "template") delete next.title;
      return next;
    });
  };

  const errors = tried ? validate(draft) : {};
  const message = (field: Field): string | undefined => {
    if (serverErrors[field]) return serverErrors[field];
    const e = errors[field];
    if (!e) return undefined;
    return e === "titleOrTemplate" ? t("titleOrTemplate") : t("required");
  };
  const count = FIELDS.filter((f) => message(f)).length;
  const busy = send.isPending;
  const locked = busy || done;
  const mustCheck = !!unknown && !unknown.checked;
  const refusal = send.isError && !unknown && !Object.keys(serverErrors).length && isRefusal(send.error instanceof ApiError ? send.error.status : undefined);
  const dirty = !done && JSON.stringify(draft) !== JSON.stringify(initial);
  const back = vacancy ? `/vacancies/${vacancy.id}` : "/vacancies";

  const submit = () => {
    if (sending.current || locked || mustCheck) return;
    setTried(true);
    if (Object.keys(validate(draft)).length) {
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }
    sending.current = true;
    setServerErrors({});
    send.mutate(toBody(draft));
  };

  return (
    <FocusLayout
      title={editing ? t("editTitle") : t("newTitle")}
      onClose={() => router.push(back)}
      dirty={dirty}
      locked={busy}
      hideBackButton={unknown ? "mobile" : undefined}
      next={
        mustCheck ? (
          <Button type="button" size="L" icon="search" loading={check.isPending} onClick={() => check.mutate()}>
            {t("checkMine")}
          </Button>
        ) : (
          <Button type="button" size="L" loading={busy} loadingLabel={t("sending")} disabled={done} onClick={submit}>
            {unknown ? t("sendAgain") : editing ? t("save") : t("publish")}
          </Button>
        )
      }
    >
      <h1 className="text-h1 font-semibold">{editing ? t("editTitle") : t("newTitle")}</h1>
      {unknown && (
        <Banner tone="warning" title={t("unknownTitle")}>
          {t("unknownText")}
        </Banner>
      )}
      {check.isError && <Banner tone="danger">{tv("list.errorText")}</Banner>}
      {recent && (
        <section aria-labelledby="recent-title" className="flex flex-col gap-2">
          <h2 id="recent-title" className="text-h3 font-semibold">
            {recent.length ? t("checkedFound") : t("checkedNone")}
          </h2>
          <ul className="flex flex-col gap-2">
            {recent.map((v) => (
              <li key={v.id}>
                <Link
                  href={`/vacancies/${v.id}`}
                  className="flex flex-col gap-0.5 rounded-md border border-border p-3 hover:bg-surface-alt"
                >
                  <span className="line-clamp-2 wrap-break-word">{vacancyName(v, templates.data) ?? tv("untitled")}</span>
                  <span className="text-[13px] text-text-secondary">{formatRelativeTime(v.created_at, locale)}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
      {editing && send.isError && !refusal && !Object.keys(serverErrors).length && (
        <Banner tone="warning">{tv("owner.unknown")}</Banner>
      )}
      {refusal && <Banner tone="danger">{t("refused")}</Banner>}
      {count > 0 && <Banner tone="danger">{t("errorsCount", { count })}</Banner>}

      {!!templates.data?.length && (
        <div role="group" aria-labelledby="tpl-label" className="flex flex-col gap-2">
          <span id="tpl-label" className="text-sm font-semibold">
            {t("template")} <span className="font-normal text-text-secondary">{t("optional")}</span>
          </span>
          <div className="flex flex-wrap gap-2">
            {templates.data.map((tpl) => (
              <FilterChip
                key={tpl.id}
                selected={draft.template === tpl.id}
                onClick={() => !locked && update({ template: draft.template === tpl.id ? null : tpl.id }, "template")}
              >
                {tpl.name}
              </FilterChip>
            ))}
          </div>
          {serverErrors.template && <p role="alert" className="text-sm text-danger-strong">{serverErrors.template}</p>}
        </div>
      )}
      <TextField
        label={t("titleLabel")}
        labelNote={draft.template !== null ? t("optional") : undefined}
        helper={t("titleHelper")}
        value={draft.title}
        maxLength={TITLE_MAX}
        showCounter
        disabled={locked}
        error={message("title")}
        onChange={(e) => update({ title: e.target.value }, "title")}
      />
      <DistrictSelect
        label={t("district")}
        options={(districts.data ?? []).map((d) => ({ id: String(d.id), name: d.name }))}
        value={draft.district}
        onValueChange={(v) => update({ district: v }, "district_id")}
        error={message("district_id")}
        disabled={locked}
      />
      <div role="radiogroup" aria-labelledby="schedule-label" className="flex flex-col gap-2">
        <span id="schedule-label" className="text-sm font-semibold">{t("schedule")}</span>
        {SCHEDULES.map((s) => (
          <RadioCard
            key={s}
            name="schedule"
            value={s}
            checked={draft.schedule === s}
            disabled={locked}
            onChange={() => update({ schedule: s }, "schedule")}
            title={tv(`scheduleOptions.${s}`)}
          />
        ))}
        {message("schedule") && <p role="alert" className="text-sm text-danger-strong">{message("schedule")}</p>}
      </div>
      <PriceField
        label={t("salary")}
        helper={t("salaryHelper")}
        value={draft.salary}
        onValueChange={(v) => update({ salary: v }, "salary")}
        error={message("salary")}
        disabled={locked}
      />
      <Textarea
        label={t("description")}
        labelNote={t("optional")}
        value={draft.description}
        maxLength={DESCRIPTION_MAX}
        showCounter
        rows={4}
        disabled={locked}
        error={message("description")}
        onChange={(e) => update({ description: e.target.value }, "description")}
      />
      <Textarea
        label={t("requirements")}
        labelNote={t("optional")}
        value={draft.requirements}
        maxLength={REQUIREMENTS_MAX}
        showCounter
        rows={3}
        disabled={locked}
        error={message("requirements")}
        onChange={(e) => update({ requirements: e.target.value }, "requirements")}
      />
    </FocusLayout>
  );
}
