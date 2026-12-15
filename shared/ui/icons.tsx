import {
  AlertCircle,
  AlertTriangle,
  ArrowLeft,
  Book,
  Broom,
  Camera,
  Car,
  Check,
  ChevronDown,
  ChevronRight,
  CircleDot,
  ClipboardList,
  Clock,
  Copy,
  Droplet,
  Ellipsis,
  ExternalLink,
  Faucet,
  Globe,
  Hammer,
  Hourglass,
  Image,
  Inbox,
  Info,
  Lock,
  LogOut,
  MinusCircle,
  MoreVertical,
  Package,
  Plug,
  Plus,
  RefreshCw,
  Search,
  Share,
  ShieldCheck,
  Sofa,
  Wallet,
  WashingMachine,
  WifiOff,
  X,
  XCircle,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/shared/lib/cn";
import { boardIcons } from "./board-icons";

/**
 * Board 04: one outline set (Lucide), stroke 1.75, currentColor.
 * Sizes: 24 in navigation, 20 inline, 16 in meta rows.
 * Names follow the Lucide names used on the board.
 */
const icons = {
  ...boardIcons,
  "clipboard-list": ClipboardList,
  plus: Plus,
  search: Search,
  "arrow-left": ArrowLeft,
  x: X,
  "more-vertical": MoreVertical,
  "chevron-right": ChevronRight,
  "chevron-down": ChevronDown,
  globe: Globe,
  "shield-check": ShieldCheck,
  clock: Clock,
  package: Package,
  camera: Camera,
  image: Image,
  copy: Copy,
  lock: Lock,
  check: Check,
  "alert-circle": AlertCircle,
  "alert-triangle": AlertTriangle,
  info: Info,
  "wifi-off": WifiOff,
  "refresh-cw": RefreshCw,
  wallet: Wallet,
  share: Share,
  "log-out": LogOut,
  inbox: Inbox,
  hourglass: Hourglass,
  "x-circle": XCircle,
  "minus-circle": MinusCircle,
  "circle-dot": CircleDot,
  "external-link": ExternalLink,
  droplet: Droplet,
  plug: Plug,
  // Category icons sent by GET /categories (Lucide names). Its "dots" is drawn as ellipsis.
  faucet: Faucet,
  hammer: Hammer,
  broom: Broom,
  sofa: Sofa,
  "washing-machine": WashingMachine,
  book: Book,
  car: Car,
  ellipsis: Ellipsis,
} satisfies Record<string, LucideIcon>;

export type IconName = keyof typeof icons;
export const iconNames = Object.keys(icons) as IconName[];

/** 24 navigation, 20 inline, 16 meta rows, 14 badges; 18/22/28/32/40 only where a board draws them. */
export type IconSize = 14 | 16 | 18 | 20 | 22 | 24 | 28 | 32 | 40;

type IconProps = {
  name: IconName;
  /** 24 navigation · 20 inline (default) · 16 meta rows */
  size?: IconSize;
  /** 1.75 by default. 2: badges, active tab, loader. 2.25: checks. 3: checkbox tick. 1.5: stars. */
  strokeWidth?: 1.5 | 1.75 | 2 | 2.25 | 3;
  className?: string;
  /** Filled star for ratings (uses the rating token). */
  filled?: boolean;
};

/** Decorative by default (aria-hidden): the text next to it, or the button's aria-label, names it. */
export function Icon({ name, size = 20, strokeWidth = 1.75, className, filled }: IconProps) {
  const Glyph = icons[name];
  return (
    <Glyph
      aria-hidden="true"
      focusable="false"
      width={size}
      height={size}
      strokeWidth={strokeWidth}
      absoluteStrokeWidth={false}
      className={cn("shrink-0", filled && "fill-rating text-rating", className)}
    />
  );
}
