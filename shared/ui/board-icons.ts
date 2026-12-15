import { createLucideIcon } from "lucide-react";

/**
 * Glyphs whose drawing on board 04 (and the status badges on board 01) differs from the
 * installed lucide-react version. Path data is copied from the artifact; Lucide renders it.
 */
type Nodes = Parameters<typeof createLucideIcon>[1];

const p = (d: string): Nodes[number] => ["path", { d, key: d }];
const c = (cx: string, cy: string, r: string): Nodes[number] => [
  "circle",
  { cx, cy, r, key: `${cx}-${cy}-${r}` },
];
const make = (name: string, ...nodes: Nodes) => createLucideIcon(name, nodes);

export const boardIcons = {
  home: make("home", p("m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"), p("M9 22V12h6v10")),
  "message-square": make(
    "message-square",
    p("M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"),
  ),
  user: make("user", c("12", "8", "4"), p("M4 21a8 8 0 0 1 16 0")),
  bell: make(
    "bell",
    p("M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"),
    p("M10.3 21a1.94 1.94 0 0 0 3.4 0"),
  ),
  briefcase: make(
    "briefcase",
    ["rect", { x: "2", y: "7", width: "20", height: "14", rx: "2", key: "r" }],
    p("M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"),
  ),
  "sliders-horizontal": make(
    "sliders-horizontal",
    p("M21 4h-7M10 4H3M21 12h-9M8 12H3M21 20h-5M12 20H3M14 2v4M8 10v4M16 18v4"),
  ),
  settings: make(
    "settings",
    p("M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z"),
    p(
      "M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1Z",
    ),
  ),
  star: make(
    "star",
    p("M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01z"),
  ),
  "map-pin": make(
    "map-pin",
    p("M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"),
    c("12", "10", "3"),
  ),
  calendar: make(
    "calendar",
    ["rect", { width: "18", height: "18", x: "3", y: "4", rx: "2", key: "r" }],
    p("M16 2v4M8 2v4M3 10h18"),
  ),
  zap: make("zap", p("M13 2 3 14h9l-1 8 10-12h-9z")),
  truck: make(
    "truck",
    p(
      "M14 18V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v11a1 1 0 0 0 1 1h2M15 18H9M19 18h2a1 1 0 0 0 1-1v-3.65a1 1 0 0 0-.22-.62L18.3 9.38a1 1 0 0 0-.78-.38H14",
    ),
    c("17", "18", "2"),
    c("7", "18", "2"),
  ),
  phone: make(
    "phone",
    p(
      "M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.13.96.36 1.9.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.91.34 1.85.57 2.81.7A2 2 0 0 1 22 16.92z",
    ),
  ),
  send: make("send", p("m22 2-7 20-4-9-9-4Z"), p("M22 2 11 13")),
  flag: make(
    "flag",
    p("M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1zM4 22v-7"),
  ),
  eye: make(
    "eye",
    p("M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z"),
    c("12", "12", "3"),
  ),
  "check-circle": make("check-circle", c("12", "12", "10"), p("m9 12 2 2 4-4")),
  /** "play" on the boards is a triangle inside a circle. */
  play: make("play", c("12", "12", "10"), p("m10 8 6 4-6 4z")),
  trash: make(
    "trash",
    p("M3 6h18M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2"),
  ),
  loader: make("loader", p("M21 12a9 9 0 1 1-6.22-8.56")),
  wrench: make(
    "wrench",
    p(
      "M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94z",
    ),
  ),
  snowflake: make(
    "snowflake",
    p("M2 12h20M12 2v20M20 16l-4-4 4-4M4 8l4 4-4 4M16 4l-4 4-4-4M8 20l4-4 4 4"),
  ),
  sparkles: make("sparkles", p("M12 3l1.9 5.8L20 11l-6.1 2.2L12 19l-1.9-5.8L4 11l6.1-2.2z")),
  "graduation-cap": make(
    "graduation-cap",
    p("M22 10 12 5 2 10l10 5 10-5z"),
    p("M6 12v5c3 3 9 3 12 0v-5"),
  ),
};
