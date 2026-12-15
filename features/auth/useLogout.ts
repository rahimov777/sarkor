"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useLocale, useTranslations } from "next-intl";
import { useToast } from "@/shared/ui/Toast";
import { logout } from "./api";
import { hardNavigate } from "./navigation";

export function useLogout() {
  const t = useTranslations("auth.session");
  const locale = useLocale();
  const toast = useToast();
  const client = useQueryClient();
  return useMutation({
    mutationFn: async () => {
      // A request still running could store refreshed cookies after the logout.
      await client.cancelQueries();
      return logout();
    },
    onSuccess: () => {
      client.clear();
      hardNavigate(locale, "/");
    },
    onError: () => toast({ kind: "error", text: t("logoutFailed") }),
  });
}
