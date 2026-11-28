import { Suspense } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { AppShell } from "@/components/app/app-shell";
import { isAdminEmail } from "@/lib/auth/admin";

async function ProtectedAppGate({ children }: { children: React.ReactNode }) {
  const supabase = await createClient();
  if (!supabase) {
    redirect("/login?setup=missing-env");
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  return (
    <AppShell userEmail={user.email} isAdmin={isAdminEmail(user.email)}>
      {children}
    </AppShell>
  );
}

export default function ProtectedAppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[100dvh] items-center justify-center bg-[var(--bg)] text-sm text-[var(--muted)]">
          Loading Freshround...
        </div>
      }
    >
      <ProtectedAppGate>{children}</ProtectedAppGate>
    </Suspense>
  );
}
