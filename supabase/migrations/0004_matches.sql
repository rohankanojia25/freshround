-- Freshround: matches table + RLS
create table if not exists public.matches (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  company_id uuid not null references public.companies(id) on delete cascade,
  score int not null check (score >= 0 and score <= 100),
  reason text not null,
  top_pick boolean not null default false,
  status text not null default 'new' check (status in ('new', 'drafted', 'skipped', 'sent')),
  skip_reason text,
  created_at timestamptz not null default now(),
  unique (user_id, company_id)
);

create index if not exists idx_matches_user_created on public.matches (user_id, created_at desc);

alter table public.matches enable row level security;

create policy "Users can view own matches"
  on public.matches for select
  using (auth.uid() = user_id);

create policy "Users can insert own matches"
  on public.matches for insert
  with check (auth.uid() = user_id);

create policy "Users can update own matches"
  on public.matches for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Users can delete own matches"
  on public.matches for delete
  using (auth.uid() = user_id);
