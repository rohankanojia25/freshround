-- Freshround: founders (shared read-only) + lookup_usage (own rows)
create table if not exists public.founders (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  name text not null,
  title text not null default 'Founder',
  email text not null,
  email_confidence int not null default 0 check (email_confidence >= 0 and email_confidence <= 100),
  source text not null,
  verified_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  unique (company_id, email)
);

create index if not exists idx_founders_company_verified on public.founders (company_id, verified_at desc);

alter table public.founders enable row level security;

create policy "Authenticated users can read founders"
  on public.founders for select
  to authenticated
  using (true);

create table if not exists public.lookup_usage (
  user_id uuid not null references public.profiles(id) on delete cascade,
  month text not null,
  count int not null default 0 check (count >= 0),
  updated_at timestamptz not null default now(),
  primary key (user_id, month)
);

alter table public.lookup_usage enable row level security;

create policy "Users can view own lookup usage"
  on public.lookup_usage for select
  using (auth.uid() = user_id);
