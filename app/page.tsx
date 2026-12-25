import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/features/auth/session";

async function HomeRedirect(): Promise<never> {
  const user = await getCurrentUser();
  redirect(user ? "/dashboard" : "/login");
}

export default function HomePage() {
  return (
    <Suspense fallback={null}>
      <HomeRedirect />
    </Suspense>
  );
}
