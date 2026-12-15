"use client";

import { useQuery } from "@tanstack/react-query";
import { useLocale, useTranslations } from "next-intl";
import { useMemo, useRef, useState } from "react";
import { CategoryPicker, type CategoryGroup } from "@/shared/forms/CategoryPicker";
import { FocusLayout } from "@/shared/layout/Layouts";
import { Button } from "@/shared/ui/Button";
import { InlineError } from "@/shared/ui/Feedback";
import { ListRowsSkeleton } from "@/shared/ui/Skeletons";
import { categoriesQuery } from "./api";
import { categoryIcon } from "./categoryIcon";

type Props = {
  step: number;
  total: number;
  /** Category ids from GET /categories. */
  value: number[];
  onValueChange: (ids: number[]) => void;
  /** Called with at least one id, all of them from the loaded list. */
  onNext: (ids: number[]) => void;
  onClose: () => void;
  /** Anything entered in the wizard so far: closing asks first. */
  dirty: boolean;
};

/**
 * M03-1 / D03-1: which categories the provider works in. A flat list: the API sends no
 * groups (every `parent` is null), so the board's group headings are left out.
 */
export function CategoriesStep({
  step,
  total,
  value,
  onValueChange,
  onNext,
  onClose,
  dirty,
}: Props) {
  const t = useTranslations("onboarding");
  const tc = useTranslations("common");
  const locale = useLocale();
  const categories = useQuery(categoriesQuery(locale));
  const [showError, setShowError] = useState(false);
  const intro = useRef<HTMLDivElement>(null);

  const groups = useMemo<CategoryGroup[]>(
    () => [
      {
        id: "all",
        name: "",
        categories: (categories.data ?? []).map((c) => ({
          id: String(c.id),
          name: c.name,
          icon: categoryIcon(c.icon),
        })),
      },
    ],
    [categories.data],
  );

  // Only ids that exist in the loaded list count, so nothing unknown is ever sent on.
  const selected = value.filter((id) => categories.data?.some((c) => c.id === id));
  const ready = !!categories.data?.length;

  function next() {
    if (selected.length === 0) {
      setShowError(true);
      // The error sits under the search field; on a scrolled phone list it would be out of view.
      intro.current?.scrollIntoView({ block: "start", behavior: "smooth" });
      return;
    }
    onNext(selected);
  }

  return (
    <FocusLayout
      step={step}
      total={total}
      onClose={onClose}
      dirty={dirty}
      next={
        <Button type="button" size="L" disabled={!ready} onClick={next}>
          {selected.length > 0 ? t("nextCount", { count: selected.length }) : t("next")}
        </Button>
      }
    >
      <div ref={intro} className="flex scroll-mt-28 flex-col gap-1.5">
        <h1 className="text-h1 font-semibold">{t("categories.title")}</h1>
        <p className="text-body text-text-secondary">{t("categories.text")}</p>
      </div>

      {categories.isPending ? (
        <div role="status" aria-label={tc("loading")}>
          <ListRowsSkeleton rows={6} />
        </div>
      ) : categories.isError ? (
        <InlineError
          title={t("categories.loadErrorTitle")}
          text={t("categories.loadErrorText")}
          action={
            <Button
              type="button"
              variant="secondary"
              icon="refresh-cw"
              loading={categories.isFetching}
              onClick={() => categories.refetch()}
            >
              {tc("actions.retry")}
            </Button>
          }
        />
      ) : !ready ? (
        <p role="status" className="text-body text-text-secondary">
          {t("categories.empty")}
        </p>
      ) : (
        <CategoryPicker
          groups={groups}
          value={selected.map(String)}
          onValueChange={(ids) => {
            onValueChange(ids.map(Number));
            if (ids.length > 0) setShowError(false);
          }}
          multiple
          placeholder={t("categories.placeholder")}
          error={showError && selected.length === 0 ? t("categories.required") : undefined}
        />
      )}
    </FocusLayout>
  );
}
