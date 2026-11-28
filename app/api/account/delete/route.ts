import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { decryptToken } from "@/lib/crypto";
import { revokeRefreshToken } from "@/lib/services/gmail";

export async function POST() {
  try {
    const supabase = await createClient();
    if (!supabase) {
      return NextResponse.json(
        { error: "Supabase is not configured." },
        { status: 503 }
      );
    }

    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const admin = createAdminClient();

    // 1. Revoke Gmail refresh token if connected
    const { data: gmailConn } = await admin
      .from("gmail_connections")
      .select("encrypted_refresh_token")
      .eq("user_id", user.id)
      .maybeSingle();

    if (gmailConn?.encrypted_refresh_token) {
      try {
        const refreshToken = decryptToken(gmailConn.encrypted_refresh_token);
        await revokeRefreshToken(refreshToken);
      } catch {
        // Continue hard delete even if revocation fails
      }
    }

    // 2. Delete all uploaded resume files in Storage under user's folder
    const { data: files } = await admin.storage
      .from("resumes")
      .list(user.id, { limit: 100 });

    if (files && files.length > 0) {
      const paths = files.map((f) => `${user.id}/${f.name}`);
      await admin.storage.from("resumes").remove(paths);
    }

    // 3. Hard-delete user rows across all user-owned tables
    await admin.from("sent_emails").delete().eq("user_id", user.id);
    await admin.from("drafts").delete().eq("user_id", user.id);
    await admin.from("matches").delete().eq("user_id", user.id);
    await admin.from("lookup_usage").delete().eq("user_id", user.id);
    await admin.from("subscriptions").delete().eq("user_id", user.id);
    await admin.from("gmail_connections").delete().eq("user_id", user.id);
    await admin.from("candidate_profiles").delete().eq("user_id", user.id);
    await admin.from("profiles").delete().eq("id", user.id);

    // 4. Hard-delete auth user
    const { error: authDelErr } = await admin.auth.admin.deleteUser(user.id);
    if (authDelErr) {
      return NextResponse.json(
        { error: authDelErr.message },
        { status: 500 }
      );
    }

    await supabase.auth.signOut();

    return NextResponse.json({ ok: true });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to delete account.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
