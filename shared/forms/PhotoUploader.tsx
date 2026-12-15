"use client";

import { useTranslations } from "next-intl";
import { useId, useRef } from "react";
import { FieldError, FieldShell } from "@/shared/ui/Field";
import { Icon } from "@/shared/ui/icons";

export type PhotoItem = {
  id: string;
  status: "done" | "uploading" | "failed";
  /** 0–100 while uploading. */
  progress?: number;
  /** Preview URL (object URL). Without one the placeholder tile is drawn. */
  src?: string;
};

type Props = {
  photos: PhotoItem[];
  onAdd: (files: File[]) => void;
  onRemove: (id: string) => void;
  onRetry: (id: string) => void;
  max?: number;
  /** Overrides for a required photo (delivery cargo): the default label says "optional". */
  label?: string;
  labelNote?: string | null;
};

const tile =
  "relative flex size-24 shrink-0 flex-col items-center justify-center rounded-sm";

/** 96x96 tiles (board 06). Optional unless the caller says otherwise; each photo uploads and fails on its own. */
export function PhotoUploader({ photos, onAdd, onRemove, onRetry, max = 5, label, labelNote }: Props) {
  const t = useTranslations("common.photos");
  const id = useId();
  const input = useRef<HTMLInputElement>(null);
  const left = max - photos.length;
  return (
    <div role="group" aria-labelledby={`${id}-label`}>
      <FieldShell
        labelId={`${id}-label`}
        label={label ?? t("label")}
        labelNote={labelNote === undefined ? t("note", { max }) : (labelNote ?? undefined)}
        messageId={`${id}-msg`}
      >
        <ul className="flex flex-wrap gap-2">
          {photos.map((photo, i) => (
            <li key={photo.id}>
              {photo.status === "done" && (
                <div className={`${tile} bg-placeholder`}>
                  {photo.src ? (
                    // eslint-disable-next-line @next/next/no-img-element -- local object URL preview
                    <img
                      src={photo.src}
                      alt={t("alt", { index: i + 1 })}
                      className="size-full rounded-sm object-cover"
                    />
                  ) : (
                    <Icon name="image" size={28} className="text-placeholder-icon" />
                  )}
                  <span className="absolute top-1 right-1">
                    <button
                      type="button"
                      aria-label={t("remove")}
                      onClick={() => onRemove(photo.id)}
                      className="hit-44 flex size-7 items-center justify-center rounded-full bg-overlay-strong text-on-primary"
                    >
                      <Icon name="x" size={16} strokeWidth={2.25} />
                    </button>
                  </span>
                </div>
              )}
              {photo.status === "uploading" && (
                <div
                  role="progressbar"
                  aria-label={t("alt", { index: i + 1 })}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={photo.progress ?? 0}
                  className={`${tile} gap-1.5 bg-surface-alt`}
                >
                  <span className="text-sm font-semibold tabular-nums">{photo.progress ?? 0}%</span>
                  <span className="h-1 w-16 rounded-full bg-border">
                    <span
                      className="block h-1 rounded-full bg-primary"
                      style={{ width: `${photo.progress ?? 0}%` }}
                    />
                  </span>
                </div>
              )}
              {photo.status === "failed" && (
                <button
                  type="button"
                  onClick={() => onRetry(photo.id)}
                  className={`${tile} gap-1 border border-danger bg-danger-subtle text-[13px] font-semibold text-danger-strong`}
                >
                  <Icon name="refresh-cw" />
                  {t("retry")}
                </button>
              )}
            </li>
          ))}
          {left > 0 && (
            <li>
              <button
                type="button"
                onClick={() => input.current?.click()}
                className={`${tile} gap-1 border border-dashed border-border-strong bg-surface text-[13px] font-semibold text-primary-hover`}
              >
                <Icon name="camera" size={24} />
                {t("add")}
              </button>
              <input
                ref={input}
                type="file"
                accept="image/*"
                multiple
                hidden
                aria-label={t("add")}
                onChange={(e) => {
                  const files = Array.from(e.target.files ?? []).slice(0, left);
                  if (files.length) onAdd(files);
                  e.target.value = "";
                }}
              />
            </li>
          )}
        </ul>
        {photos.some((p) => p.status === "failed") && <FieldError>{t("failed")}</FieldError>}
      </FieldShell>
    </div>
  );
}
