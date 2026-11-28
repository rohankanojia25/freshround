import { Suspense } from "react";
import { createClient } from "@/lib/supabase/server";
import { safeTimezone } from "@/lib/services/matching";
import { SentList, type SentEmailItem } from "@/components/sent/sent-list";

async function SentContent() {
  const supabase = await createClient();
  if (!supabase) return null;

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return null;

  const [{ data: profileRow }, { data: sentRows }] = await Promise.all([
    supabase
      .from("profiles")
      .select("timezone")
      .eq("id", user.id)
      .maybeSingle(),
    supabase
      .from("sent_emails")
      .select(
        "id, to_email, subject, sent_at, followups_enabled, followups_sent, next_followup_at, status"
      )
      .eq("user_id", user.id)
      .order("sent_at", { ascending: false })
      .limit(50),
  ]);

  const timezone = safeTimezone(profileRow?.timezone);

  return (
    <SentList
      initialItems={(sentRows ?? []) as SentEmailItem[]}
      timezone={timezone}
    />
  );
}

export default function SentPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-heading text-3xl text-[var(--text)]">Sent</h1>
        <p className="mt-1 text-base text-[var(--muted)]">
          Track sent notes, scheduled follow-ups, and mark replies to stop
          follow-ups instantly.
        </p>
      </div>

      <Suspense
        fallback={
          <div className="h-48 rounded-[20px] border border-[var(--border)] bg-[var(--surface)]" />
        }
      >
        <SentContent />
      </Suspense>
    </div>
  );
}
