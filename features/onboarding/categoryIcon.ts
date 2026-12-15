import { iconNames, type IconName } from "@/shared/ui/icons";

const aliases: Record<string, IconName> = { dots: "ellipsis" };
const known = new Set<string>(iconNames);

/** The API sends a Lucide icon name. An unknown or missing one is drawn as "ellipsis". */
export function categoryIcon(name: string | undefined): IconName {
  if (!name) return "ellipsis";
  if (name in aliases) return aliases[name];
  return known.has(name) ? (name as IconName) : "ellipsis";
}
