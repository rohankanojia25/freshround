import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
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

    const { data: conn } = await supabase
      .from("gmail_connections")
      .select("encrypted_refresh_token")
      .eq("user_id", user.id)
      .maybeSingle();

    if (conn?.encrypted_refresh_token) {
      try {
        const token = decryptToken(conn.encrypted_refresh_token);
        await revokeRefreshToken(token);
      } catch {
        // Proceed with deletion even if token decryption/revocation fails
      }
    }

    await supabase.from("gmail_connections").delete().eq("user_id", user.id);

    return NextResponse.json({ ok: true });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to disconnect Gmail.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
