import { NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { isAdminEmail } from "@/lib/auth/admin";

const bodySchema = z.object({ plan: z.enum(["free", "starter", "pro"]) });

/** Admin only: set a user's plan by hand (testing, comps, support). */
export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const supabase = await createClient();
  if (!supabase) {
    return NextResponse.json({ error: "Supabase is not configured." }, { status: 503 });
  }
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user || !isAdminEmail(user.email)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Plan must be free, starter or pro." }, { status: 400 });
  }

  const { id } = await context.params;
  const { data, error } = await createAdminClient()
    .from("profiles")
    .update({ plan: parsed.data.plan })
    .eq("id", id)
    .select("id, plan")
    .maybeSingle();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  if (!data) return NextResponse.json({ error: "User not found." }, { status: 404 });
  return NextResponse.json({ ok: true, plan: data.plan });
}
