import { cookies } from "next/headers";
import { Suspense } from "react";
import { HomeScreen } from "@/features/home/HomeScreen";
import { SESSION_COOKIE } from "@/shared/lib/session";


export default function HomePage() {
  return (
    <Suspense fallback={<HomeScreen hasSession={false} />}>
      <Home />
    </Suspense>
  );
}

/** Guests don't ask the API who they are. */
async function Home() {
  return <HomeScreen hasSession={(await cookies()).has(SESSION_COOKIE)} />;
}
