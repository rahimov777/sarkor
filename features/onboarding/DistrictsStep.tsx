"use client";

import { useQuery } from "@tanstack/react-query";
import { useLocale, useTranslations } from "next-intl";
import { useId, useRef, useState } from "react";
import { FocusLayout } from "@/shared/layout/Layouts";
import { Button } from "@/shared/ui/Button";
import { CheckRow } from "@/shared/ui/Choice";
import { FieldError } from "@/shared/ui/Field";
import { InlineError } from "@/shared/ui/Feedback";
import { ListRowsSkeleton } from "@/shared/ui/Skeletons";
import { districtsQuery } from "./api";

type Props = {
  step: number;
  total: number;
  /** District ids from GET /districts. */
  value: number[];
  onValueChange: (ids: number[]) => void;
  /** Called with at least one id, all of them from the loaded list. */
  onNext: (ids: number[]) => void;
  onBack: () => void;
  onClose: () => void;
  /** Anything entered in the wizard so far: closing asks first. */
  dirty: boolean;
};

/**
 * M03-2: the districts the provider works in. Several can be chosen; the board has no search.
 * Names are shown exactly as the API sends them (the board's "н." prefix is not in the data).
 */
export function DistrictsStep({
  step,
  total,
  value,
  onValueChange,
  onNext,
  onBack,
  onClose,
  dirty,
}: Props) {
  const t = useTranslations("onboarding");
  const tc = useTranslations("common");
  const locale = useLocale();
  const districts = useQuery(districtsQuery(locale));
  const [showError, setShowError] = useState(false);
  const intro = useRef<HTMLDivElement>(null);
  const titleId = useId();

  // Only ids that exist in the loaded list count, so nothing unknown is ever sent on.
  const selected = value.filter((id) => districts.data?.some((d) => d.id === id));
  const ready = !!districts.data?.length;

  function toggle(id: number, checked: boolean) {
    const next = checked ? [...selected, id] : selected.filter((v) => v !== id);
    onValueChange(next);
    if (next.length > 0) setShowError(false);
  }

  function next() {
    if (selected.length === 0) {
      setShowError(true);
      intro.current?.scrollIntoView({ block: "start", behavior: "smooth" });
      return;
    }
    onNext(selected);
  }

  return (
    <FocusLayout
      step={step}
      total={total}
      onBack={onBack}
      onClose={onClose}
      dirty={dirty}
      next={
        <Button type="button" size="L" disabled={!ready} onClick={next}>
          {t("next")}
        </Button>
      }
    >
      <div ref={intro} className="flex scroll-mt-28 flex-col gap-1.5">
        <h1 id={titleId} className="text-h1 font-semibold">
          {t("districts.title")}
        </h1>
        <p className="text-body text-text-secondary">{t("districts.text")}</p>
      </div>

      {districts.isPending ? (
        <div role="status" aria-label={tc("loading")}>
          <ListRowsSkeleton rows={4} />
        </div>
      ) : districts.isError ? (
        <InlineError
          title={t("districts.loadErrorTitle")}
          text={t("districts.loadErrorText")}
          action={
            <Button
              type="button"
              variant="secondary"
              icon="refresh-cw"
              loading={districts.isFetching}
              onClick={() => districts.refetch()}
            >
              {tc("actions.retry")}
            </Button>
          }
        />
      ) : !ready ? (
        <p role="status" className="text-body text-text-secondary">
          {t("districts.empty")}
        </p>
      ) : (
        <div className="flex flex-col gap-3">
          {showError && selected.length === 0 && <FieldError>{t("districts.required")}</FieldError>}
          <div role="group" aria-labelledby={titleId}>
            {districts.data.map((d) => (
              <CheckRow
                key={d.id}
                icon="map-pin"
                label={d.name}
                checked={selected.includes(d.id)}
                onChange={(e) => toggle(d.id, e.target.checked)}
              />
            ))}
          </div>
        </div>
      )}
    </FocusLayout>
  );
}
