-- Freshround: subscriptions table + RLS
create table if not exists public.subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  provider text not null check (provider in ('stripe', 'razorpay')),
  provider_sub_id text unique not null,
  provider_customer_id text,
  plan text not null check (plan in ('starter', 'pro')),
  interval text not null default 'monthly' check (interval in ('monthly', 'yearly')),
  status text not null check (status in ('active', 'canceled', 'past_due', 'incomplete')),
  cancel_at_period_end boolean not null default false,
  current_period_end timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_subscriptions_user on public.subscriptions (user_id, updated_at desc);

alter table public.subscriptions enable row level security;

create policy "Users can view own subscriptions"
  on public.subscriptions for select
  using (auth.uid() = user_id);
