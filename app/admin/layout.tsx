import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft, ShieldAlert } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { isAdminSupabaseConfigured } from "@/lib/supabase/admin";
import { isAdminEmail } from "@/lib/auth/admin";
import { AdminShell } from "@/components/admin/admin-shell";

async function AdminGate({ children }: { children: React.ReactNode }) {
  const supabase = await createClient();
  if (!supabase) redirect("/login?setup=missing-env");

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login?next=/admin");

  if (!isAdminEmail(user.email)) {
    return (
      <main className="flex min-h-[100dvh] items-center justify-center px-4">
        <div className="max-w-md rounded-[18px] border border-[var(--border)] bg-[var(--surface)] p-6 text-center shadow-[var(--shadow-card)]">
          <ShieldAlert className="mx-auto h-8 w-8 text-[var(--accent)]" aria-hidden="true" />
          <h1 className="mt-3 font-heading text-2xl">Admin access required</h1>
          <p className="mt-2 text-[0.95rem] text-[var(--muted)]">
            {user.email} is not on the admin list.
          </p>
          <Link href="/app/matches" className="btn-secondary mt-5">
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Back to app
          </Link>
        </div>
      </main>
    );
  }

  if (!isAdminSupabaseConfigured()) {
    return (
      <main className="p-6 text-[var(--ink)]">
        Add SUPABASE_SERVICE_ROLE_KEY to the environment to use the admin dashboard.
      </main>
    );
  }

  return <AdminShell email={user.email}>{children}</AdminShell>;
}

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[100dvh] items-center justify-center text-[var(--muted)]">
          Loading admin…
        </div>
      }
    >
      <AdminGate>{children}</AdminGate>
    </Suspense>
  );
}
