"use client";

import { useTranslations } from "next-intl";
import { useId, useState } from "react";
import { Button } from "@/shared/ui/Button";
import { CheckRow } from "@/shared/ui/Choice";
import { FieldError } from "@/shared/ui/Field";
import { Icon, type IconName } from "@/shared/ui/icons";
import { SearchField } from "@/shared/ui/SearchField";

export type CategoryOption = { id: string; name: string; icon: IconName; note?: string };
/** An empty `name` draws the group without a heading (a flat list). */
export type CategoryGroup = { id: string; name: string; categories: CategoryOption[] };

type Props = {
  /** Reference data, already in the current language. */
  groups: CategoryGroup[];
  value: string[];
  onValueChange: (ids: string[]) => void;
  /** Several categories (onboarding) or one (create task). */
  multiple?: boolean;
  placeholder?: string;
  error?: string;
  showCount?: boolean;
};

/** Search, groups with icons, single or multi select, no-results state (board 06). */
export function CategoryPicker({
  groups,
  value,
  onValueChange,
  multiple,
  placeholder,
  error,
  showCount,
}: Props) {
  const t = useTranslations("common.categories");
  const name = useId();
  const [query, setQuery] = useState("");
  const q = query.trim().toLocaleLowerCase();
  const visible = groups
    .map((g) => ({
      ...g,
      categories: g.categories.filter((c) => c.name.toLocaleLowerCase().includes(q)),
    }))
    .filter((g) => g.categories.length > 0);

  function toggle(id: string, checked: boolean) {
    if (!multiple) onValueChange([id]);
    else onValueChange(checked ? [...value, id] : value.filter((v) => v !== id));
  }

  return (
    <div className="flex flex-col gap-3">
      <SearchField
        label={t("search")}
        placeholder={placeholder}
        value={query}
        onValueChange={setQuery}
      />
      {error && <FieldError>{error}</FieldError>}
      {visible.map((g) => (
        <div
          key={g.id}
          role={g.name ? "group" : undefined}
          aria-labelledby={g.name ? `${name}-${g.id}` : undefined}
          className="flex flex-col gap-3"
        >
          {g.name && (
            <p
              id={`${name}-${g.id}`}
              className="pt-1 text-[13px] leading-6 font-semibold text-text-secondary"
            >
              {g.name}
            </p>
          )}
          <div>
            {g.categories.map((c) => (
              <CheckRow
                key={c.id}
                kind={multiple ? "checkbox" : "radio"}
                name={name}
                icon={c.icon}
                label={c.name}
                description={c.note}
                checked={value.includes(c.id)}
                onChange={(e) => toggle(c.id, e.target.checked)}
              />
            ))}
          </div>
        </div>
      ))}
      {visible.length === 0 && (
        <div role="status" className="flex flex-col items-center gap-2 px-2 py-6 text-center">
          <Icon name="search" size={28} className="text-text-secondary" />
          <b className="text-body font-semibold">{t("emptyTitle")}</b>
          <span className="text-[14px] leading-6 text-text-secondary">{t("emptyText")}</span>
          <Button variant="ghost" onClick={() => setQuery("")}>
            {t("clearSearch")}
          </Button>
        </div>
      )}
      {showCount && (
        <p className="text-sm text-text-secondary tabular-nums">
          {t("selected", { count: value.length })}
        </p>
      )}
    </div>
  );
}
