import type { AvatarTint } from "@/shared/ui/Display";
import type { IconName } from "@/shared/ui/icons";

/**
 * Every place that depends on the customer/provider mode switch (Q4) reads from this file.
 * If accounts become separate, remove `Mode` here and the "switch mode" item in AvatarMenu.
 */
export type Mode = "customer" | "provider";

/** What the headers need to know about the viewer. */
export type Viewer =
  | { kind: "guest" }
  | {
      kind: "user";
      mode: Mode;
      name: string;
      avatar?: string;
      tint?: AvatarTint;
      unreadMessages: number;
      unreadNotifications: number;
    };

export type NavKey =
  | "home"
  | "myTasks"
  | "post"
  | "findTasks"
  | "myJobs"
  | "messages"
  | "profile"
  | "tasks"
  | "vacancies"
  | "howItWorks";

/** Provisional: the plan gives the Profile tab's menu screen no route. */
export const PROFILE_MENU_PATH = "/profile";

type Tab = { key: NavKey; href: string; icon: IconName };

const home: Tab = { key: "home", href: "/dashboard", icon: "home" };
const messages: Tab = { key: "messages", href: "/messages", icon: "message-square" };
const profile: Tab = { key: "profile", href: PROFILE_MENU_PATH, icon: "user" };

/** Bottom tab bar (§5.2). `post` is drawn as the centre button. */
export const TABS: Record<Mode, readonly Tab[]> = {
  customer: [
    home,
    { key: "myTasks", href: "/my/tasks", icon: "clipboard-list" },
    { key: "post", href: "/tasks/new", icon: "plus" },
    messages,
    profile,
  ],
  provider: [
    home,
    { key: "findTasks", href: "/tasks", icon: "search" },
    { key: "myJobs", href: "/my/jobs", icon: "briefcase" },
    messages,
    profile,
  ],
};

/**
 * Desktop header links (§5.1). Only pages that exist are linked: "howItWorks" comes back with its
 * content. Vacancies need a session (GET /vacancies is not anonymous), so guests don't get the link.
 */
export const HEADER_LINKS: Record<
  "guest" | Mode,
  readonly { key: "tasks" | "findTasks" | "vacancies" | "howItWorks"; href: string }[]
> = {
  guest: [{ key: "tasks", href: "/tasks" }],
  customer: [{ key: "tasks", href: "/tasks" }, { key: "vacancies", href: "/vacancies" }],
  provider: [{ key: "findTasks", href: "/tasks" }, { key: "vacancies", href: "/vacancies" }],
};

export function loginHref(returnUrl?: string) {
  return returnUrl ? `/auth/login?returnUrl=${encodeURIComponent(returnUrl)}` : "/auth/login";
}
