"use client";

import * as Dialog from "@radix-ui/react-dialog";
import { useTranslations } from "next-intl";
import { useRef, type ReactNode } from "react";
import { useReturnFocus } from "@/shared/hooks/useReturnFocus";
import { cn } from "@/shared/lib/cn";
import { Button } from "./Button";
import { IconButton } from "./IconButton";

type SheetProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: ReactNode;
  /** Actions under the content: full width on mobile, right-aligned from lg. */
  footer?: ReactNode;
  /** Desktop width: 480 (default) or 560. */
  wide?: boolean;
  children: ReactNode;
};

/**
 * One component, two shapes (board 08): bottom sheet below lg, centred dialog from lg.
 * Radix provides the focus trap, Escape, scroll lock and labelling.
 */
export function Sheet({ open, onOpenChange, title, footer, wide, children }: SheetProps) {
  const t = useTranslations("common.actions");
  const returnFocus = useReturnFocus();
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="scrim fixed inset-0 z-40 bg-scrim" />
        <Dialog.Content
          {...returnFocus}
          aria-describedby={undefined}
          className={cn(
            "motion-sheet fixed inset-x-0 bottom-0 z-50 flex max-h-[92dvh] flex-col rounded-t-lg bg-surface shadow-e2 outline-none",
            "lg:inset-0 lg:m-auto lg:h-fit lg:rounded-lg",
            wide ? "lg:w-[560px]" : "lg:w-[480px]",
          )}
        >
          <div className="flex shrink-0 flex-col gap-1 px-4 pt-2 lg:px-6 lg:pt-6">
            <span aria-hidden="true" className="h-1 w-10 self-center rounded-full bg-border lg:hidden" />
            <div className="flex items-center justify-between gap-2">
              <Dialog.Title className="min-w-0 text-h2 font-semibold wrap-break-word lg:text-h2-lg">
                {title}
              </Dialog.Title>
              <Dialog.Close asChild>
                <IconButton icon="x" label={t("close")} />
              </Dialog.Close>
            </div>
          </div>
          <div className="flex min-h-0 flex-col gap-3.5 overflow-y-auto overscroll-contain px-4 pt-1 pb-[max(24px,env(safe-area-inset-bottom))] lg:px-6 lg:pb-6">
            {children}
            {footer && (
              <div className="flex flex-col gap-2 lg:flex-row-reverse lg:justify-start">{footer}</div>
            )}
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

type ConfirmDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  /** What will happen. */
  description: string;
  confirmLabel: string;
  cancelLabel?: string;
  danger?: boolean;
  loading?: boolean;
  onConfirm: () => void;
};

/** 360px card with stacked buttons at every width (board 08). */
export function ConfirmDialog(p: ConfirmDialogProps) {
  const t = useTranslations("common.actions");
  const returnFocus = useReturnFocus();
  const cancel = useRef<HTMLButtonElement>(null);
  return (
    <Dialog.Root open={p.open} onOpenChange={p.onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="scrim fixed inset-0 z-40 bg-scrim" />
        <Dialog.Content
          {...returnFocus}
          // The safe choice gets focus first, so a stray Enter can't lose data.
          onOpenAutoFocus={(e) => {
            returnFocus.onOpenAutoFocus();
            e.preventDefault();
            cancel.current?.focus();
          }}
          role="alertdialog"
          // A confirmation needs a choice: tapping the scrim doesn't dismiss it. Escape cancels.
          onInteractOutside={(e) => e.preventDefault()}
          className="motion-dialog fixed inset-0 z-50 m-auto flex h-fit max-h-[92dvh] w-[calc(100%-32px)] max-w-[360px] flex-col gap-3 overflow-y-auto rounded-lg bg-surface p-6 shadow-e2 outline-none"
        >
          <Dialog.Title className="text-h2 font-semibold wrap-break-word">{p.title}</Dialog.Title>
          <Dialog.Description className="text-body text-text-secondary">
            {p.description}
          </Dialog.Description>
          <div className="flex flex-col gap-2 pt-2">
            <Button
              size="L"
              fullWidth
              variant={p.danger ? "danger" : "primary"}
              loading={p.loading}
              onClick={p.onConfirm}
            >
              {p.confirmLabel}
            </Button>
            <Dialog.Close asChild>
              <Button ref={cancel} size="L" fullWidth variant="ghost" disabled={p.loading}>
                {p.cancelLabel ?? t("cancel")}
              </Button>
            </Dialog.Close>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
