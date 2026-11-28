-- Freshround: drafts table + RLS
create table if not exists public.drafts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  match_id uuid not null references public.matches(id) on delete cascade,
  founder_id uuid references public.founders(id) on delete set null,
  subject text not null,
  body text not null,
  version int not null default 1 check (version >= 1),
  status text not null default 'draft' check (status in ('draft', 'approved', 'sent', 'skipped')),
  created_at timestamptz not null default now()
);

create index if not exists idx_drafts_user_match_ver on public.drafts (user_id, match_id, version desc);

alter table public.drafts enable row level security;

create policy "Users can view own drafts"
  on public.drafts for select
  using (auth.uid() = user_id);

create policy "Users can insert own drafts"
  on public.drafts for insert
  with check (auth.uid() = user_id);

create policy "Users can update own drafts"
  on public.drafts for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Users can delete own drafts"
  on public.drafts for delete
  using (auth.uid() = user_id);
