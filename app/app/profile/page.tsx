import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowRight, LogOut, User } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { ThemeSettingsControl } from "@/components/theme-toggle";
import { ResumeAdviceCard } from "@/components/profile/resume-advice-card";
import { GmailConnectionCard } from "@/components/profile/gmail-connection-card";
import { DigestSettingsCard } from "@/components/profile/digest-settings-card";
import { DataControlsCard } from "@/components/profile/data-controls-card";

async function ProfileDetails() {
  const supabase = await createClient();
  const userResult = supabase ? await supabase.auth.getUser() : null;
  const user = userResult?.data.user;

  let headline: string | null = null;
  let hasProfile = false;
  let gmailEmail: string | null = null;
  let gmailConnectedAt: string | null = null;
  let digestEnabled = true;
  let digestHour = 8;
  let digestWeekends = false;

  if (supabase && user) {
    const [{ data }, { data: gmailConn }, { data: profRow }] = await Promise.all([
      supabase
        .from("candidate_profiles")
        .select("profile_json")
        .eq("user_id", user.id)
        .maybeSingle(),
      supabase
        .from("gmail_connections")
        .select("email, connected_at")
        .eq("user_id", user.id)
        .maybeSingle(),
      supabase
        .from("profiles")
        .select("digest_enabled, digest_hour, digest_weekends")
        .eq("id", user.id)
        .maybeSingle(),
    ]);

    if (data?.profile_json && typeof data.profile_json === "object") {
      hasProfile = true;
      headline =
        (data.profile_json as { headline?: string }).headline ?? null;
    }

    if (gmailConn) {
      gmailEmail = gmailConn.email;
      gmailConnectedAt = gmailConn.connected_at;
    }

    if (profRow) {
      digestEnabled = profRow.digest_enabled ?? true;
      digestHour = profRow.digest_hour ?? 8;
      digestWeekends = profRow.digest_weekends ?? false;
    }
  }

  return (
    <>
      <section className="rounded-[12px] border border-[var(--border)] bg-[var(--surface)] p-6 shadow-[var(--shadow-card)]">
        <div className="flex items-center gap-3">
          <div className="inline-flex h-11 w-11 items-center justify-center rounded-[12px] bg-[var(--primary)]/12 text-[var(--primary)]">
            <User className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <h2 className="font-heading text-2xl text-[var(--text)]">Account</h2>
            <p className="text-sm text-[var(--muted)]">
              {user?.email ?? "Signed in"}
            </p>
          </div>
        </div>

        {headline && (
          <p className="mt-4 rounded-[12px] border border-[var(--border)] bg-[var(--bg)] p-3 text-sm text-[var(--text)]">
            {headline}
          </p>
        )}

        <div className="mt-4 flex flex-wrap gap-3">
          <Link
            href="/app/onboarding"
            className="inline-flex min-h-[44px] items-center gap-2 rounded-[12px] border border-[var(--border)] bg-[var(--bg)] px-4 py-2 text-sm font-medium text-[var(--text)] transition-colors hover:border-[var(--primary)]"
          >
            {hasProfile ? "Update resume & preferences" : "Complete onboarding"}
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
          <Link
            href="/app/billing"
            className="inline-flex min-h-[44px] items-center gap-2 rounded-[12px] border border-[var(--border)] bg-[var(--bg)] px-4 py-2 text-sm font-medium text-[var(--text)] transition-colors hover:border-[var(--primary)]"
          >
            Billing &amp; Usage
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </section>

      <GmailConnectionCard
        connectedEmail={gmailEmail}
        connectedAt={gmailConnectedAt}
      />

      <DigestSettingsCard
        initialEnabled={digestEnabled}
        initialHour={digestHour}
        initialWeekends={digestWeekends}
      />

      <ResumeAdviceCard hasProfile={hasProfile} />
    </>
  );
}

export default function ProfilePage() {
  async function signOut() {
    "use server";
    const client = await createClient();
    if (client) {
      await client.auth.signOut();
    }
    redirect("/login");
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-heading text-3xl text-[var(--text)]">Profile</h1>
        <p className="mt-1 text-base text-[var(--muted)]">
          Your background, appearance, and account controls.
        </p>
      </div>

      <Suspense
        fallback={
          <div className="h-44 rounded-[12px] border border-[var(--border)] bg-[var(--surface)]" />
        }
      >
        <ProfileDetails />
      </Suspense>

      <section className="rounded-[12px] border border-[var(--border)] bg-[var(--surface)] p-6 shadow-[var(--shadow-card)]">
        <h2 className="font-heading text-2xl text-[var(--text)]">Appearance</h2>
        <p className="mt-1 mb-4 text-sm text-[var(--muted)]">
          Follows your system theme by default.
        </p>
        <ThemeSettingsControl />
      </section>

      <DataControlsCard />

      <form action={signOut}>
        <button
          type="submit"
          className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-[12px] border border-[var(--border)] bg-[var(--surface)] px-5 py-2.5 text-sm font-medium text-[var(--text)] transition-colors hover:border-[var(--primary)]"
        >
          <LogOut className="h-4 w-4" aria-hidden="true" />
          Sign out
        </button>
      </form>
    </div>
  );
}
