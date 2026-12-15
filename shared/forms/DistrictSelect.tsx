"use client";

import { useTranslations } from "next-intl";
import { useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { useIsDesktop } from "@/shared/hooks/useIsDesktop";
import { cn } from "@/shared/lib/cn";
import { describe, FieldShell, fieldBoxClass } from "@/shared/ui/Field";
import { Icon } from "@/shared/ui/icons";
import { SearchField } from "@/shared/ui/SearchField";
import { Sheet } from "@/shared/ui/Sheet";

export type DistrictOption = { id: string; name: string };

type Props = {
  /** Already in the current language (reference data). */
  options: DistrictOption[];
  value: string | null;
  onValueChange: (id: string) => void;
  label?: ReactNode;
  error?: ReactNode;
  disabled?: boolean;
};

/** Below lg: bottom sheet with search. From lg: dropdown with the e2 shadow (board 06). */
export function DistrictSelect({ options, value, onValueChange, label, error, disabled }: Props) {
  const t = useTranslations("common.fields");
  const id = useId();
  const isDesktop = useIsDesktop();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const selected = options.find((o) => o.id === value);
  const title = label ?? t("district");
  const dropdownOpen = open && isDesktop;

  useEffect(() => {
    if (!dropdownOpen) return;
    const close = (e: PointerEvent) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", close);
    return () => document.removeEventListener("pointerdown", close);
  }, [dropdownOpen]);

  function choose(next: string) {
    onValueChange(next);
    close();
  }
  function close() {
    setOpen(false);
    setQuery("");
    trigger.current?.focus();
  }

  const q = query.trim().toLocaleLowerCase();
  const filtered = q ? options.filter((o) => o.name.toLocaleLowerCase().includes(q)) : options;

  return (
    <div ref={root} className="relative w-full">
      <FieldShell
        labelId={`${id}-label`}
        label={title}
        error={error}
        disabled={disabled}
        messageId={`${id}-msg`}
      >
        <button
          ref={trigger}
          type="button"
          data-focus-proxy=""
          disabled={disabled}
          aria-haspopup={isDesktop ? "listbox" : "dialog"}
          aria-expanded={open}
          aria-labelledby={`${id}-label ${id}-value`}
          aria-describedby={describe(`${id}-msg`, { error })["aria-describedby"]}
          onClick={() => setOpen((v) => !v)}
          className={cn(
            fieldBoxClass({ error: !!error, disabled }),
            "text-left",
            !disabled &&
              "focus-visible:border-primary focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary focus-visible:shadow-field",
          )}
        >
          <Icon name="map-pin" className="text-text-secondary" />
          <span
            id={`${id}-value`}
            className={cn("min-w-0 flex-1", !selected && "text-text-secondary")}
          >
            {selected?.name ?? t("districtPlaceholder")}
          </span>
        </button>
      </FieldShell>

      {dropdownOpen && (
        <div className="absolute inset-x-0 top-full z-30 mt-1 max-h-80 overflow-auto rounded-md border border-border bg-surface px-3.5 py-1 shadow-e2">
          <OptionList
            labelledBy={`${id}-label`}
            options={options}
            value={value}
            onChoose={choose}
            onClose={close}
            autoFocus
          />
        </div>
      )}

      <Sheet open={open && !isDesktop} onOpenChange={(o) => (o ? setOpen(true) : close())} title={title}>
        <SearchField
          label={t("search")}
          placeholder={t("districtSearch")}
          value={query}
          onValueChange={setQuery}
        />
        {filtered.length > 0 ? (
          <OptionList
            labelledBy={`${id}-label`}
            options={filtered}
            value={value}
            onChoose={choose}
            onClose={close}
          />
        ) : (
          <p role="status" className="py-4 text-center text-sm text-text-secondary">
            {t("nothingFound")}
          </p>
        )}
      </Sheet>
    </div>
  );
}

type ListProps = {
  options: DistrictOption[];
  value: string | null;
  onChoose: (id: string) => void;
  onClose: () => void;
  labelledBy: string;
  autoFocus?: boolean;
};

function OptionList({ options, value, onChoose, onClose, labelledBy, autoFocus }: ListProps) {
  const refs = useRef<(HTMLDivElement | null)[]>([]);
  const current = Math.max(
    0,
    options.findIndex((o) => o.id === value),
  );

  useEffect(() => {
    if (autoFocus) refs.current[current]?.focus();
    // Only when the list opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function onKeyDown(e: KeyboardEvent, i: number) {
    const last = options.length - 1;
    const to =
      e.key === "ArrowDown"
        ? Math.min(i + 1, last)
        : e.key === "ArrowUp"
          ? Math.max(i - 1, 0)
          : e.key === "Home"
            ? 0
            : e.key === "End"
              ? last
              : null;
    if (to !== null) {
      e.preventDefault();
      refs.current[to]?.focus();
    } else if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      onChoose(options[i].id);
    } else if (e.key === "Escape") {
      e.preventDefault();
      onClose();
    } else if (e.key === "Tab" && autoFocus) {
      onClose();
    }
  }

  return (
    <div role="listbox" aria-labelledby={labelledBy} className="flex flex-col">
      {options.map((o, i) => {
        const active = o.id === value;
        return (
          <div
            key={o.id}
            ref={(el) => {
              refs.current[i] = el;
            }}
            role="option"
            aria-selected={active}
            tabIndex={i === current ? 0 : -1}
            onClick={() => onChoose(o.id)}
            onKeyDown={(e) => onKeyDown(e, i)}
            className={cn(
              "flex min-h-12 cursor-pointer items-center justify-between gap-3 border-b border-divider text-body",
              active ? "font-semibold text-primary-strong" : "text-text-primary",
            )}
          >
            {o.name}
            {active && <Icon name="check" strokeWidth={2.25} className="text-primary" />}
          </div>
        );
      })}
    </div>
  );
}
