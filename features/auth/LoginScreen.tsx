"use client";

import { useSearchParams } from "next/navigation";
import { useRouter } from "@/i18n/navigation";
import { CodeStep } from "./CodeStep";
import { PhoneStep } from "./PhoneStep";
import { setPendingLogin, usePendingLogin } from "./pendingLogin";

/** Phone, then code: two steps on one route (plan §6.2, boards M01 and D01). */
export function LoginScreen() {
  const router = useRouter();
  const returnUrl = useSearchParams().get("returnUrl");
  const pending = usePendingLogin();

  function close() {
    setPendingLogin(null);
    router.push("/");
  }

  return pending?.step === "code" ? (
    <CodeStep pending={pending} returnUrl={returnUrl} onClose={close} />
  ) : (
    // Remounts when the stored number becomes known (the server never knows it).
    <PhoneStep key={pending?.phone ?? ""} pending={pending} onClose={close} />
  );
}
