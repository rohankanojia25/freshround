import { NextResponse } from "next/server";
import {
  syncSubscriptionToProfile,
  verifyStripeWebhookSignature,
} from "@/lib/services/billing";

export async function POST(request: Request) {
  const rawBody = await request.text();
  const signature = request.headers.get("stripe-signature");

  if (!verifyStripeWebhookSignature(rawBody, signature)) {
    return NextResponse.json({ error: "Invalid signature" }, { status: 400 });
  }

  try {
    const event = JSON.parse(rawBody) as {
      type: string;
      data?: { object?: Record<string, unknown> };
    };
    const obj = event.data?.object ?? {};
    const metadata = (obj.metadata ?? {}) as Record<string, string | undefined>;
    const userId = metadata.user_id;
    const plan = metadata.plan === "pro" ? "pro" : "starter";
    const interval = metadata.interval === "yearly" ? "yearly" : "monthly";

    if (event.type === "checkout.session.completed" && userId) {
      const subId = String(obj.subscription || obj.id || "");
      if (subId) {
        await syncSubscriptionToProfile({
          userId,
          provider: "stripe",
          providerSubId: subId,
          providerCustomerId: obj.customer ? String(obj.customer) : null,
          plan,
          interval,
          status: "active",
          cancelAtPeriodEnd: false,
        });
      }
    } else if (
      (event.type === "customer.subscription.updated" ||
        event.type === "customer.subscription.deleted") &&
      userId
    ) {
      const subId = String(obj.id || "");
      const rawStatus = String(obj.status || "");
      const status =
        event.type === "customer.subscription.deleted" ||
        rawStatus === "canceled"
          ? "canceled"
          : rawStatus === "past_due"
            ? "past_due"
            : rawStatus === "active" || rawStatus === "trialing"
              ? "active"
              : "incomplete";

      const periodEndSec = Number(obj.current_period_end ?? 0);
      const currentPeriodEnd = periodEndSec
        ? new Date(periodEndSec * 1000).toISOString()
        : null;

      if (subId) {
        await syncSubscriptionToProfile({
          userId,
          provider: "stripe",
          providerSubId: subId,
          providerCustomerId: obj.customer ? String(obj.customer) : null,
          plan,
          interval,
          status,
          cancelAtPeriodEnd: Boolean(obj.cancel_at_period_end),
          currentPeriodEnd,
        });
      }
    }

    return NextResponse.json({ received: true });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Webhook processing failed.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
