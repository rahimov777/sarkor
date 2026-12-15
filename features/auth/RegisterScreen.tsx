"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import { useLocale, useTranslations } from "next-intl";
import { useSearchParams } from "next/navigation";
import { useEffect, useId } from "react";
import { Controller, useForm } from "react-hook-form";
import { z } from "zod";
import { useRouter } from "@/i18n/navigation";
import { ApiError } from "@/shared/api/error";
import { NAME_MAX, type Me } from "@/shared/api/schemas";
import { FocusLayout } from "@/shared/layout/Layouts";
import { loginHref } from "@/shared/layout/nav";
import { Button } from "@/shared/ui/Button";
import { RadioCard } from "@/shared/ui/Choice";
import { Banner } from "@/shared/ui/Feedback";
import { SegmentedControl } from "@/shared/ui/SegmentedControl";
import { TextField } from "@/shared/ui/TextField";
import { patchMe } from "./api";
import { afterLogin, hardNavigate } from "./navigation";

const FORM = "register";
const ROLES = [
  { value: "customer", icon: "clipboard-list" },
  { value: "provider", icon: "briefcase" },
  { value: "both", icon: "refresh-cw" },
] as const;

const schema = z.object({
  name: z.string().trim().min(1).max(NAME_MAX),
  language: z.enum(["tg", "ru"]),
  role: z.enum(["customer", "provider", "both"]),
});
type Values = z.infer<typeof schema>;

/** Opening this page again must not reset a registered user's roles. */
function initialRole(me: Me): Values["role"] {
  if (!me.name.trim() || !me.is_executor) return "customer";
  return me.is_customer ? "both" : "provider";
}

/**
 * M02 / D02 over PATCH /me. The board's district field is left out: the backend has nowhere to
 * store it (open question F). Providers go to the dashboard until onboarding exists (Phase 2).
 */
export function RegisterScreen({ me }: { me: Me }) {
  const t = useTranslations("auth");
  const locale = useLocale();
  const router = useRouter();
  const returnUrl = useSearchParams().get("returnUrl");
  const languageLabel = useId();

  const { register, control, handleSubmit, formState, getValues } = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { name: me.name, language: locale, role: initialRole(me) },
  });

  const save = useMutation({
    mutationFn: ({ name, language, role }: Values) =>
      patchMe({
        name,
        language,
        is_customer: role !== "provider",
        is_executor: role !== "customer",
      }),
  });
  const status = save.error instanceof ApiError ? save.error.status : save.error ? -1 : null;
  const nameRefused = save.error instanceof ApiError && "name" in save.error.fields;

  // In an effect: FocusLayout has removed its "unsaved changes" question by then.
  const { isSuccess } = save;
  useEffect(() => {
    if (!isSuccess) return;
    hardNavigate(getValues("language"), afterLogin(returnUrl));
  }, [isSuccess, getValues, returnUrl]);
  useEffect(() => {
    if (status === 401) hardNavigate(locale, loginHref("/auth/register"));
  }, [status, locale]);

  const busy = save.isPending || isSuccess;

  return (
    <FocusLayout
      title={t("register.header")}
      narrow
      dirty={formState.isDirty && !isSuccess && status !== 401}
      onClose={() => router.push("/")}
      next={
        <Button type="submit" form={FORM} size="L" loading={busy} loadingLabel={t("register.saving")}>
          {t("register.submit")}
        </Button>
      }
    >
      <div className="flex flex-col gap-1.5">
        <h1 className="text-h1 font-semibold">{t("register.title")}</h1>
        <p className="text-body text-text-secondary">{t("register.text")}</p>
      </div>
      <form
        id={FORM}
        noValidate
        className="flex flex-col gap-4 lg:gap-6"
        onSubmit={handleSubmit((values) => {
          if (!busy) save.mutate(values);
        })}
      >
        <TextField
          {...register("name", { onChange: () => save.isError && save.reset() })}
          label={t("register.name")}
          placeholder={t("register.namePlaceholder")}
          autoComplete="name"
          maxLength={NAME_MAX}
          disabled={busy}
          error={
            formState.errors.name
              ? t("register.nameRequired")
              : nameRefused
                ? t("register.nameRefused")
                : undefined
          }
        />
        <div className="flex flex-col gap-1.5">
          <span id={languageLabel} className="text-sm font-semibold">
            {t("register.language")}
          </span>
          <Controller
            control={control}
            name="language"
            render={({ field }) => (
              <SegmentedControl
                labelledBy={languageLabel}
                value={field.value}
                onValueChange={field.onChange}
                options={[
                  { value: "tg", label: "Тоҷикӣ" },
                  { value: "ru", label: "Русский" },
                ]}
              />
            )}
          />
        </div>
        <fieldset disabled={busy} className="flex min-w-0 flex-col gap-2">
          <legend className="pb-1.5 text-sm font-semibold">{t("register.role")}</legend>
          {ROLES.map(({ value, icon }) => (
            <RadioCard
              key={value}
              {...register("role")}
              value={value}
              icon={icon}
              title={t(`register.roles.${value}.title`)}
              description={t(`register.roles.${value}.text`)}
            />
          ))}
        </fieldset>
      </form>
      {status !== null && status !== 401 && !nameRefused && (
        <Banner tone="danger" title={t(status === 0 ? "network.title" : "register.failedTitle")}>
          {t(status === 0 ? "network.text" : "register.failedText")}
        </Banner>
      )}
    </FocusLayout>
  );
}
