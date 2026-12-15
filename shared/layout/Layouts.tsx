"use client";

import { useTranslations } from "next-intl";
import { useEffect, useState, type ReactNode } from "react";
import { cn } from "@/shared/lib/cn";
import { Button } from "@/shared/ui/Button";
import { ProgressBar, StepLabel } from "@/shared/ui/Feedback";
import { Logo } from "@/shared/ui/Logo";
import { ConfirmDialog } from "@/shared/ui/Sheet";
import { BottomTabBar } from "./BottomTabBar";
import { DesktopHeader, type ViewerActions } from "./DesktopHeader";
import { LanguageSwitch } from "./LanguageSwitch";
import { FocusTopBar, PublicHeader } from "./MobileBars";
import { useLiveViewer } from "./useUnread";
import type { NavKey, Viewer } from "./nav";

/** Everything in here sticks to the bottom below lg. `data-bottom-stack` drives scroll-padding. */
function BottomStack({ children }: { children: ReactNode }) {
  return (
    <div data-bottom-stack="" className="sticky bottom-0 z-20 lg:hidden">
      {children}
    </div>
  );
}

const shell = "flex min-h-dvh flex-col";

type ShellProps = ViewerActions & {
  viewer: Viewer;
  active?: NavKey;
  returnUrl?: string;
  /** StickyActionBar. */
  action?: ReactNode;
  children: ReactNode;
};

/** L1: public pages. Logged-in users also get the tab bar on mobile. */
export function PublicLayout({ viewer: given, active, returnUrl, action, children, ...rest }: ShellProps) {
  const viewer = useLiveViewer(given);
  return (
    <div className={shell}>
      <PublicHeader viewer={viewer} returnUrl={returnUrl} />
      <DesktopHeader viewer={viewer} active={active} returnUrl={returnUrl} {...rest} />
      <main className="flex min-w-0 flex-1 flex-col">{children}</main>
      {(action || viewer.kind === "user") && (
        <BottomStack>
          {action}
          {viewer.kind === "user" && (
            <BottomTabBar
              mode={viewer.mode}
              active={active}
              unreadMessages={viewer.unreadMessages}
            />
          )}
        </BottomStack>
      )}
    </div>
  );
}

type AppLayoutProps = Omit<ShellProps, "viewer" | "returnUrl"> & {
  viewer: Extract<Viewer, { kind: "user" }>;
  /** AppBar. */
  bar: ReactNode;
};

/** L2: logged-in pages. */
export function AppLayout({ viewer: given, active, bar, action, children, ...rest }: AppLayoutProps) {
  const viewer = useLiveViewer(given);
  return (
    <div className={shell}>
      {bar}
      <DesktopHeader viewer={viewer} active={active} {...rest} />
      <main className="flex min-w-0 flex-1 flex-col">{children}</main>
      <BottomStack>
        {action}
        <BottomTabBar mode={viewer.mode} active={active} unreadMessages={viewer.unreadMessages} />
      </BottomStack>
    </div>
  );
}

type FocusLayoutProps = {
  /** Wizards and login: step and total. Register: `title` instead (M02). */
  step?: number;
  total?: number;
  title?: string;
  /** Leaves the wizard (the caller navigates). Asks first when `dirty`. */
  onClose: () => void;
  onBack?: () => void;
  /** Unsaved changes: closing asks for confirmation. */
  dirty?: boolean;
  /** Work in flight that must not be interrupted (e.g. publishing): close and back are disabled. */
  locked?: boolean;
  /** The main button (Next, Publish…), size L. */
  next: ReactNode;
  /** Login and register use the 520px card; wizards 640px. */
  narrow?: boolean;
  /** Login has no Back button next to the main one on phones (M01); D01 draws it. */
  hideBackButton?: boolean | "mobile";
  children: ReactNode;
};

/** L3: forms and wizards. No tab bar; centred card from lg. */
export function FocusLayout(p: FocusLayoutProps) {
  const t = useTranslations("common");
  const [asking, setAsking] = useState(false);
  const close = () => {
    if (p.locked) return;
    if (p.dirty) setAsking(true);
    else p.onClose();
  };
  const warnOnUnload = !!p.dirty || !!p.locked;

  // Closing the browser tab or reloading: the browser shows its own question.
  useEffect(() => {
    if (!warnOnUnload) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [warnOnUnload]);

  return (
    <div className={shell}>
      <FocusTopBar
        step={p.step}
        total={p.total}
        title={p.title}
        onClose={close}
        onBack={p.onBack}
        disabled={p.locked}
      />
      <header className="hidden border-b border-border bg-surface lg:block">
        <div className="mx-auto flex max-w-[1200px] items-center gap-4 px-8 py-2.5">
          <Logo size={28} wordmarkClassName="text-[20px]" />
          <span className="flex-1" />
          <LanguageSwitch />
          <Button variant="ghost" icon="x" disabled={p.locked} onClick={close}>
            {t("actions.close")}
          </Button>
        </div>
      </header>
      <main className="flex min-w-0 flex-1 flex-col lg:items-center lg:px-6 lg:pt-10 lg:pb-16">
        <div
          className={cn(
            "flex w-full flex-1 flex-col lg:flex-none lg:gap-6 lg:rounded-lg lg:border lg:border-border lg:bg-surface lg:p-8",
            p.narrow ? "lg:max-w-[520px]" : "lg:max-w-[640px]",
          )}
        >
          {p.step && p.total && (
            <div className="hidden flex-col gap-2 text-text-secondary lg:flex">
              <StepLabel step={p.step} total={p.total} />
              <ProgressBar step={p.step} total={p.total} />
            </div>
          )}
          <div className="flex flex-1 flex-col gap-4 p-4 sm:px-6 md:px-8 lg:gap-6 lg:p-0">
            {p.children}
          </div>
          {/* One footer, two shapes: sticky bar below lg, row inside the card from lg. */}
          <div
            data-bottom-stack=""
            className="sticky bottom-0 z-20 flex items-center gap-2 border-t border-border bg-surface px-4 pt-3 pb-[max(16px,env(safe-area-inset-bottom))] shadow-e1-up *:min-w-0 *:flex-1 lg:static lg:justify-between lg:gap-3 lg:border-divider lg:px-0 lg:pt-5 lg:pb-0 lg:shadow-none lg:*:flex-none"
          >
            {p.onBack && p.hideBackButton !== true ? (
              <Button
                variant="secondary"
                size="L"
                icon="arrow-left"
                className={cn(
                  "[&>svg]:hidden lg:[&>svg]:block",
                  p.hideBackButton === "mobile" && "max-lg:hidden",
                )}
                disabled={p.locked}
                onClick={p.onBack}
              >
                {t("actions.back")}
              </Button>
            ) : (
              <span className="hidden lg:block" />
            )}
            {p.next}
          </div>
        </div>
      </main>
      <ConfirmDialog
        open={asking}
        onOpenChange={setAsking}
        title={t("leave.title")}
        description={t("leave.text")}
        confirmLabel={t("leave.confirm")}
        onConfirm={() => {
          setAsking(false);
          p.onClose();
        }}
      />
    </div>
  );
}

type ConversationLayoutProps = Omit<AppLayoutProps, "bar" | "action" | "children"> & {
  /** Which pane a phone shows. From lg both are visible. */
  view: "list" | "conversation";
  /** AppBar for the phone's list screen. */
  listBar: ReactNode;
  list: ReactNode;
  listTitle: string;
  /** Chat header + context strip. */
  header?: ReactNode;
  messages: ReactNode;
  messagesLabel: string;
  composer?: ReactNode;
};

/** L4: full screen on mobile (no tab bar in a conversation), two panes inside L2 from lg (D09). */
export function ConversationLayout(p: ConversationLayoutProps) {
  const viewer = useLiveViewer(p.viewer);
  const inChat = p.view === "conversation";
  return (
    <div className={cn(shell, inChat && "max-lg:h-dvh")}>
      {!inChat && p.listBar}
      <DesktopHeader
        viewer={viewer}
        active={p.active}
        onSwitchMode={p.onSwitchMode}
        onLogout={p.onLogout}
      />
      <main className="flex min-h-0 w-full flex-1 flex-col lg:mx-auto lg:max-w-[1200px] lg:px-8 lg:py-6">
        <div className="flex min-h-0 flex-1 bg-surface lg:h-[720px] lg:flex-none lg:overflow-hidden lg:rounded-[16px] lg:border lg:border-border">
          <div
            className={cn(
              "w-full min-w-0 flex-col lg:flex lg:w-[360px] lg:shrink-0 lg:border-r lg:border-border",
              inChat ? "hidden" : "flex",
            )}
          >
            <div className="hidden border-b border-border p-4 lg:block">
              <h1 className="text-h2-lg font-semibold">{p.listTitle}</h1>
            </div>
            <div className="min-h-0 flex-1 lg:overflow-y-auto">{p.list}</div>
          </div>
          <div
            className={cn(
              "min-w-0 flex-1 flex-col bg-background lg:flex",
              inChat ? "flex" : "hidden",
            )}
          >
            {p.header}
            {/* Focusable so the keyboard can scroll it. */}
            <div
              role="region"
              aria-label={p.messagesLabel}
              tabIndex={0}
              className="focus-ring-inset flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto p-4"
            >
              {p.messages}
            </div>
            {p.composer && (
              <div className="pb-[env(safe-area-inset-bottom)] lg:pb-0">{p.composer}</div>
            )}
          </div>
        </div>
      </main>
      {!inChat && (
        <BottomStack>
          <BottomTabBar
            mode={viewer.mode}
            active={p.active}
            unreadMessages={viewer.unreadMessages}
          />
        </BottomStack>
      )}
    </div>
  );
}
