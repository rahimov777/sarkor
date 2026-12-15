"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { useTranslations } from "next-intl";
import { cn } from "@/shared/lib/cn";
import { Icon, type IconName } from "./icons";

export type ToastKind = "success" | "error" | "info";
export type ToastOptions = {
  kind: ToastKind;
  text: string;
  action?: { label: string; onClick: () => void };
};

const glyph: Record<ToastKind, [IconName, string]> = {
  success: ["check-circle", "text-toast-success"],
  error: ["alert-circle", "text-toast-error"],
  info: ["info", "text-toast-info"],
};

/** Errors stay until dismissed, so they get a close button when they have no action. */
export function Toast({ kind, text, action, onClose }: ToastOptions & { onClose?: () => void }) {
  const t = useTranslations("common.actions");
  const [name, color] = glyph[kind];
  return (
    <div
      role="status"
      className="pointer-events-auto flex min-h-13 w-full max-w-[328px] items-center gap-2.5 rounded-md bg-text-primary py-1.5 pr-3 pl-3.5 text-on-primary shadow-e2"
    >
      <Icon name={name} className={color} />
      <span className="min-w-0 flex-1 text-[15px] leading-5 wrap-break-word">{text}</span>
      {action && (
        <button
          type="button"
          onClick={() => {
            action.onClick();
            onClose?.();
          }}
          className="min-h-11 rounded-sm px-1 text-[15px] font-semibold text-toast-action"
        >
          {action.label}
        </button>
      )}
      {kind === "error" && !action && onClose && (
        <button
          type="button"
          aria-label={t("close")}
          onClick={onClose}
          className="hit-44 -mr-1 flex size-8 shrink-0 items-center justify-center rounded-sm"
        >
          <Icon name="x" />
        </button>
      )}
    </div>
  );
}

type Item = ToastOptions & { id: number; leaving?: boolean };

const AUTO_HIDE_MS = 4000;
const FADE_MS = 200;

const ToastContext = createContext<((toast: ToastOptions) => void) | null>(null);

export function useToast() {
  const show = useContext(ToastContext);
  if (!show) throw new Error("useToast must be used inside ToastProvider");
  return show;
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<Item[]>([]);
  const nextId = useRef(0);

  const show = useCallback((toast: ToastOptions) => {
    nextId.current += 1;
    const id = nextId.current;
    setItems((list) => [...list.slice(-2), { ...toast, id }]);
  }, []);
  const leave = useCallback(
    (id: number) => setItems((l) => l.map((i) => (i.id === id ? { ...i, leaving: true } : i))),
    [],
  );
  const remove = useCallback((id: number) => setItems((l) => l.filter((i) => i.id !== id)), []);

  return (
    <ToastContext.Provider value={show}>
      {children}
      {/* Above the bottom tab bar / sticky bar on mobile; bottom centre from lg. */}
      <div className="pointer-events-none fixed inset-x-0 bottom-[calc(80px+env(safe-area-inset-bottom))] z-60 flex flex-col items-center gap-2 px-4 lg:bottom-6">
        {items.map((item) => (
          <TimedToast key={item.id} item={item} leave={leave} remove={remove} />
        ))}
      </div>
    </ToastContext.Provider>
  );
}

type TimedProps = { item: Item; leave: (id: number) => void; remove: (id: number) => void };

function TimedToast({ item, leave, remove }: TimedProps) {
  const { id, kind, leaving } = item;
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (leaving) {
      const timer = setTimeout(() => remove(id), FADE_MS);
      return () => clearTimeout(timer);
    }
    if (kind === "error" || paused) return;
    const timer = setTimeout(() => leave(id), AUTO_HIDE_MS);
    return () => clearTimeout(timer);
  }, [id, kind, leaving, paused, leave, remove]);

  const close = useMemo(() => () => leave(id), [id, leave]);

  return (
    <div
      data-leaving={leaving || undefined}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
      onPointerEnter={() => setPaused(true)}
      onPointerLeave={() => setPaused(false)}
      className={cn("motion-toast flex w-full justify-center")}
    >
      <Toast {...item} onClose={close} />
    </div>
  );
}
