export type PlanTier = "free" | "starter" | "pro";
export type BillingInterval = "monthly" | "yearly";
export type BillingCurrency = "USD" | "INR";
export type BillingProvider = "stripe" | "razorpay";

export interface PlanConfig {
  id: PlanTier;
  name: string;
  matchLimit: number;
  matchWindow: "lifetime" | "daily";
  founderLookupsLimit: number;
  founderLookupWindow: "lifetime" | "monthly";
  maxFollowupsPerThread: number;
  usdMonthly: number;
  inrMonthly: number;
  usdYearly: number;
  inrYearly: number;
}

export const PLAN_CONFIGS: Record<PlanTier, PlanConfig> = {
  free: {
    id: "free",
    name: "Free",
    matchLimit: 3,
    matchWindow: "lifetime",
    founderLookupsLimit: 1,
    founderLookupWindow: "lifetime",
    maxFollowupsPerThread: 0,
    usdMonthly: 0,
    inrMonthly: 0,
    usdYearly: 0,
    inrYearly: 0,
  },
  starter: {
    id: "starter",
    name: "Starter",
    matchLimit: 3,
    matchWindow: "daily",
    founderLookupsLimit: 60,
    founderLookupWindow: "monthly",
    maxFollowupsPerThread: 2,
    usdMonthly: 12,
    inrMonthly: 499,
    usdYearly: 120, // 2 months free
    inrYearly: 4990, // 2 months free
  },
  pro: {
    id: "pro",
    name: "Pro",
    matchLimit: 8,
    matchWindow: "daily",
    founderLookupsLimit: 200,
    founderLookupWindow: "monthly",
    maxFollowupsPerThread: 2,
    usdMonthly: 19,
    inrMonthly: 899,
    usdYearly: 190, // 2 months free
    inrYearly: 8990, // 2 months free
  },
};

export function getPlanConfig(plan?: string | null): PlanConfig {
  if (plan === "starter" || plan === "pro") {
    return PLAN_CONFIGS[plan];
  }
  return PLAN_CONFIGS.free;
}

export function getProviderPlanId(
  provider: BillingProvider,
  plan: "starter" | "pro",
  interval: BillingInterval
): string {
  const map: Record<string, string | undefined> = {
    "stripe:starter:monthly": process.env.STRIPE_PRICE_STARTER_MONTHLY,
    "stripe:starter:yearly": process.env.STRIPE_PRICE_STARTER_YEARLY,
    "stripe:pro:monthly": process.env.STRIPE_PRICE_PRO_MONTHLY,
    "stripe:pro:yearly": process.env.STRIPE_PRICE_PRO_YEARLY,
    "razorpay:starter:monthly": process.env.RAZORPAY_PLAN_STARTER_MONTHLY,
    "razorpay:starter:yearly": process.env.RAZORPAY_PLAN_STARTER_YEARLY,
    "razorpay:pro:monthly": process.env.RAZORPAY_PLAN_PRO_MONTHLY,
    "razorpay:pro:yearly": process.env.RAZORPAY_PLAN_PRO_YEARLY,
  };

  const id = map[`${provider}:${plan}:${interval}`];
  if (!id) {
    throw new Error(
      `Missing billing plan ID env var for ${provider} ${plan} ${interval}.`
    );
  }
  return id;
}
