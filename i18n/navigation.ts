import { createNavigation } from "next-intl/navigation";
import { routing } from "./routing";

/** Locale-aware wrappers. Use these instead of next/link and next/navigation in app code. */
export const { Link, redirect, usePathname, useRouter, getPathname } =
  createNavigation(routing);
