import { createHmac, timingSafeEqual } from "node:crypto";
import { createAdminClient } from "@/lib/supabase/admin";
import {
  getProviderPlanId,
  type BillingCurrency,
  type BillingInterval,
  type BillingProvider,
} from "@/lib/config/plans";

export interface CheckoutParams {
  userId: string;
  userEmail: string;
  plan: "starter" | "pro";
  interval: BillingInterval;
  currency: BillingCurrency;
  returnUrl: string;
}

function getStripeKey(): string {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) throw new Error("STRIPE_SECRET_KEY is not configured.");
  return key;
}

function getRazorpayAuth(): string {
  const keyId = process.env.RAZORPAY_KEY_ID;
  const keySecret = process.env.RAZORPAY_KEY_SECRET;
  if (!keyId || !keySecret) {
    throw new Error("RAZORPAY_KEY_ID or RAZORPAY_KEY_SECRET is not configured.");
  }
  return Buffer.from(`${keyId}:${keySecret}`).toString("base64");
}

export async function createStripeCheckoutSession(
  params: Omit<CheckoutParams, "currency">
): Promise<{ url: string }> {
  const key = getStripeKey();
  const priceId = getProviderPlanId("stripe", params.plan, params.interval);

  const form = new URLSearchParams({
    mode: "subscription",
    "line_items[0][price]": priceId,
    "line_items[0][quantity]": "1",
    success_url: `${params.returnUrl}?billing=success`,
    cancel_url: `${params.returnUrl}?billing=cancelled`,
    customer_email: params.userEmail,
    "metadata[user_id]": params.userId,
    "metadata[plan]": params.plan,
    "metadata[interval]": params.interval,
    "subscription_data[metadata][user_id]": params.userId,
    "subscription_data[metadata][plan]": params.plan,
    "subscription_data[metadata][interval]": params.interval,
  });

  const res = await fetch("https://api.stripe.com/v1/checkout/sessions", {
    method: "POST",
    headers: {
      authorization: `Bearer ${key}`,
      "content-type": "application/x-www-form-urlencoded",
    },
    body: form.toString(),
  });

  const data = (await res.json()) as { url?: string; error?: { message?: string } };
  if (!res.ok || !data.url) {
    throw new Error(data.error?.message || "Stripe checkout creation failed.");
  }

  return { url: data.url };
}

export async function createStripePortalSession(params: {
  customerId: string;
  returnUrl: string;
}): Promise<{ url: string }> {
  const key = getStripeKey();
  const res = await fetch("https://api.stripe.com/v1/billing_portal/sessions", {
    method: "POST",
    headers: {
      authorization: `Bearer ${key}`,
      "content-type": "application/x-www-form-urlencoded",
    },
    body: new URLSearchParams({
      customer: params.customerId,
      return_url: params.returnUrl,
    }).toString(),
  });

  const data = (await res.json()) as { url?: string; error?: { message?: string } };
  if (!res.ok || !data.url) {
    throw new Error(data.error?.message || "Stripe portal creation failed.");
  }
  return { url: data.url };
}

export async function cancelStripeAtPeriodEnd(subId: string): Promise<void> {
  const key = getStripeKey();
  const res = await fetch(`https://api.stripe.com/v1/subscriptions/${subId}`, {
    method: "POST",
    headers: {
      authorization: `Bearer ${key}`,
      "content-type": "application/x-www-form-urlencoded",
    },
    body: new URLSearchParams({ cancel_at_period_end: "true" }).toString(),
  });
  if (!res.ok) {
    const err = await res.text();
    throw new Error(`Stripe cancel failed: ${err}`);
  }
}

export async function createRazorpaySubscription(
  params: Omit<CheckoutParams, "currency" | "returnUrl">
): Promise<{ url: string; subscriptionId: string }> {
  const auth = getRazorpayAuth();
  const planId = getProviderPlanId("razorpay", params.plan, params.interval);

  const res = await fetch("https://api.razorpay.com/v1/subscriptions", {
    method: "POST",
    headers: {
      authorization: `Basic ${auth}`,
      "content-type": "application/json",
    },
    body: JSON.stringify({
      plan_id: planId,
      total_count: params.interval === "yearly" ? 10 : 120,
      customer_notify: 1,
      notes: {
        user_id: params.userId,
        plan: params.plan,
        interval: params.interval,
        email: params.userEmail,
      },
    }),
  });

  const data = (await res.json()) as {
    id?: string;
    short_url?: string;
    error?: { description?: string };
  };
  if (!res.ok || !data.short_url || !data.id) {
    throw new Error(
      data.error?.description || "Razorpay subscription creation failed."
    );
  }

  return { url: data.short_url, subscriptionId: data.id };
}

export async function cancelRazorpayAtPeriodEnd(subId: string): Promise<void> {
  const auth = getRazorpayAuth();
  const res = await fetch(
    `https://api.razorpay.com/v1/subscriptions/${subId}/cancel`,
    {
      method: "POST",
      headers: {
        authorization: `Basic ${auth}`,
        "content-type": "application/json",
      },
      body: JSON.stringify({ cancel_at_cycle_end: 1 }),
    }
  );
  if (!res.ok) {
    const err = await res.text();
    throw new Error(`Razorpay cancel failed: ${err}`);
  }
}

export async function createCheckoutForUser(
  params: CheckoutParams
): Promise<{ provider: BillingProvider; url: string }> {
  if (params.currency === "INR") {
    const res = await createRazorpaySubscription(params);
    return { provider: "razorpay", url: res.url };
  }
  const res = await createStripeCheckoutSession(params);
  return { provider: "stripe", url: res.url };
}

export function verifyStripeWebhookSignature(
  rawBody: string,
  signatureHeader: string | null
): boolean {
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!secret || !signatureHeader) return false;

  const parts = Object.fromEntries(
    signatureHeader.split(",").map((kv) => {
      const [k, v] = kv.split("=");
      return [k?.trim(), v?.trim()];
    })
  );
  const timestamp = parts.t;
  const v1 = parts.v1;
  if (!timestamp || !v1) return false;

  const expected = createHmac("sha256", secret)
    .update(`${timestamp}.${rawBody}`)
    .digest("hex");

  const a = Buffer.from(expected, "hex");
  const b = Buffer.from(v1, "hex");
  return a.length === b.length && timingSafeEqual(a, b);
}

export function verifyRazorpayWebhookSignature(
  rawBody: string,
  signatureHeader: string | null
): boolean {
  const secret = process.env.RAZORPAY_WEBHOOK_SECRET;
  if (!secret || !signatureHeader) return false;

  const expected = createHmac("sha256", secret).update(rawBody).digest("hex");
  const a = Buffer.from(expected, "hex");
  const b = Buffer.from(signatureHeader.trim(), "hex");
  return a.length === b.length && timingSafeEqual(a, b);
}

export async function syncSubscriptionToProfile(params: {
  userId: string;
  provider: BillingProvider;
  providerSubId: string;
  providerCustomerId?: string | null;
  plan: "starter" | "pro";
  interval?: BillingInterval;
  status: "active" | "canceled" | "past_due" | "incomplete";
  cancelAtPeriodEnd?: boolean;
  currentPeriodEnd?: string | null;
}): Promise<void> {
  const admin = createAdminClient();
  const nowIso = new Date().toISOString();

  await admin.from("subscriptions").upsert(
    {
      user_id: params.userId,
      provider: params.provider,
      provider_sub_id: params.providerSubId,
      provider_customer_id: params.providerCustomerId ?? null,
      plan: params.plan,
      interval: params.interval ?? "monthly",
      status: params.status,
      cancel_at_period_end: params.cancelAtPeriodEnd ?? false,
      current_period_end: params.currentPeriodEnd ?? null,
      updated_at: nowIso,
    },
    { onConflict: "provider_sub_id" }
  );

  // Downgrade to free when canceled or period has ended; keep active plan until period end
  const periodEnded =
    params.currentPeriodEnd && new Date(params.currentPeriodEnd) <= new Date();

  const effectivePlan =
    params.status === "active" && !periodEnded ? params.plan : "free";

  await admin
    .from("profiles")
    .update({ plan: effectivePlan })
    .eq("id", params.userId);
}
