import { NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { lookupFounderForCompany } from "@/lib/services/founderLookup";

export const maxDuration = 60;

const lookupSchema = z.object({
  matchId: z.string().uuid(),
});

export async function POST(request: Request) {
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

    const body = await request.json();
    const parsed = lookupSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid matchId." },
        { status: 400 }
      );
    }

    const { data: matchRow, error: matchErr } = await supabase
      .from("matches")
      .select("id, company_id, companies(id, name, domain)")
      .eq("id", parsed.data.matchId)
      .eq("user_id", user.id)
      .maybeSingle();

    if (matchErr) {
      return NextResponse.json({ error: matchErr.message }, { status: 500 });
    }

    if (!matchRow) {
      return NextResponse.json({ error: "Match not found." }, { status: 404 });
    }

    const compRel = matchRow.companies as
      | { id: string; name: string; domain: string }
      | Array<{ id: string; name: string; domain: string }>
      | null;
    const company = Array.isArray(compRel) ? compRel[0] : compRel;

    if (!company) {
      return NextResponse.json({ error: "Company not found." }, { status: 404 });
    }

    const result = await lookupFounderForCompany({
      userId: user.id,
      companyId: company.id,
      companyName: company.name,
      domain: company.domain,
    });

    if (result.code === "LIMIT_REACHED") {
      return NextResponse.json(result, { status: 403 });
    }

    return NextResponse.json(result);
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Founder lookup failed.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
