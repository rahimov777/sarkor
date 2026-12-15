"use client";

import { RegisterScreen } from "./RegisterScreen";
import { RequireUser } from "./RequireUser";

export function RegisterPageContent() {
  return <RequireUser registration>{(me) => <RegisterScreen me={me} />}</RequireUser>;
}
