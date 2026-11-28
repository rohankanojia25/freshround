import { NextResponse } from "next/server";
import {
  syncSubscriptionToProfile,
  verifyRazorpayWebhookSignature,
} from "@/lib/services/billing";

export async function POST(request: Request) {
  const rawBody = await request.text();
  const signature = request.headers.get("x-razorpay-signature");

  if (!verifyRazorpayWebhookSignature(rawBody, signature)) {
    return NextResponse.json({ error: "Invalid signature" }, { status: 400 });
  }

  try {
    const event = JSON.parse(rawBody) as {
      event: string;
      payload?: {
        subscription?: {
          entity?: {
            id?: string;
            customer_id?: string;
            status?: string;
            current_end?: number;
            notes?: Record<string, string | undefined>;
          };
        };
      };
    };

    const sub = event.payload?.subscription?.entity;
    const userId = sub?.notes?.user_id;
    const plan = sub?.notes?.plan === "pro" ? "pro" : "starter";
    const interval = sub?.notes?.interval === "yearly" ? "yearly" : "monthly";

    if (sub?.id && userId) {
      const currentPeriodEnd = sub.current_end
        ? new Date(sub.current_end * 1000).toISOString()
        : null;

      let status: "active" | "canceled" | "past_due" | "incomplete" = "active";
      let cancelAtPeriodEnd = false;

      if (
        event.event === "subscription.cancelled" ||
        event.event === "subscription.completed"
      ) {
        status = "canceled";
        cancelAtPeriodEnd = true;
      } else if (event.event === "subscription.halted") {
        status = "past_due";
      }

      await syncSubscriptionToProfile({
        userId,
        provider: "razorpay",
        providerSubId: sub.id,
        providerCustomerId: sub.customer_id ?? null,
        plan,
        interval,
        status,
        cancelAtPeriodEnd,
        currentPeriodEnd,
      });
    }

    return NextResponse.json({ received: true });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Webhook processing failed.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
