export const previewNames = [
  "public-guest",
  "public-customer",
  "app-top",
  "app-detail",
  "focus",
  "focus-login",
  "messages",
  "conversation",
] as const;

export type PreviewName = (typeof previewNames)[number];
