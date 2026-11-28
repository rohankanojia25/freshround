import { NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import {
  cancelRazorpayAtPeriodEnd,
  cancelStripeAtPeriodEnd,
  createStripePortalSession,
} from "@/lib/services/billing";

const manageSchema = z.object({
  action: z.enum(["portal", "cancel"]),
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
    const parsed = manageSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid action." }, { status: 400 });
    }

    const { data: sub } = await supabase
      .from("subscriptions")
      .select(
        "id, provider, provider_sub_id, provider_customer_id, status, cancel_at_period_end"
      )
      .eq("user_id", user.id)
      .eq("status", "active")
      .order("updated_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (!sub) {
      return NextResponse.json(
        { error: "No active subscription found." },
        { status: 404 }
      );
    }

    const appUrl =
      process.env.NEXT_PUBLIC_APP_URL || new URL(request.url).origin;

    if (parsed.data.action === "portal") {
      if (sub.provider === "stripe" && sub.provider_customer_id) {
        const portal = await createStripePortalSession({
          customerId: sub.provider_customer_id,
          returnUrl: `${appUrl}/app/billing`,
        });
        return NextResponse.json({ url: portal.url });
      }
      return NextResponse.json(
        {
          error:
            "Billing portal is available for Stripe subscriptions. Use Cancel at period end below.",
        },
        { status: 400 }
      );
    }

    if (sub.provider === "stripe") {
      await cancelStripeAtPeriodEnd(sub.provider_sub_id);
    } else {
      await cancelRazorpayAtPeriodEnd(sub.provider_sub_id);
    }

    const admin = createAdminClient();
    await admin
      .from("subscriptions")
      .update({
        cancel_at_period_end: true,
        updated_at: new Date().toISOString(),
      })
      .eq("id", sub.id);

    return NextResponse.json({ ok: true, cancelAtPeriodEnd: true });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to update subscription.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
