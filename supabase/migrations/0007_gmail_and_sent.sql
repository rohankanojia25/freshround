-- Freshround: gmail_connections + sent_emails
create table if not exists public.gmail_connections (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  email text not null,
  encrypted_refresh_token text not null,
  connected_at timestamptz not null default now()
);

alter table public.gmail_connections enable row level security;

create policy "Users can view own gmail connection"
  on public.gmail_connections for select
  using (auth.uid() = user_id);

create policy "Users can insert own gmail connection"
  on public.gmail_connections for insert
  with check (auth.uid() = user_id);

create policy "Users can update own gmail connection"
  on public.gmail_connections for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Users can delete own gmail connection"
  on public.gmail_connections for delete
  using (auth.uid() = user_id);

create table if not exists public.sent_emails (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  draft_id uuid not null references public.drafts(id) on delete cascade,
  to_email text not null,
  subject text not null,
  body text not null,
  gmail_message_id text not null,
  gmail_thread_id text not null,
  rfc_message_id text,
  sent_at timestamptz not null default now(),
  followups_enabled boolean not null default true,
  followups_sent int not null default 0 check (followups_sent >= 0 and followups_sent <= 2),
  next_followup_at timestamptz,
  status text not null default 'active' check (status in ('active', 'replied', 'stopped', 'bounced'))
);

create index if not exists idx_sent_emails_user_sent on public.sent_emails (user_id, sent_at desc);
create index if not exists idx_sent_emails_followup_due on public.sent_emails (status, followups_enabled, next_followup_at);

alter table public.sent_emails enable row level security;

create policy "Users can view own sent emails"
  on public.sent_emails for select
  using (auth.uid() = user_id);

create policy "Users can insert own sent emails"
  on public.sent_emails for insert
  with check (auth.uid() = user_id);

create policy "Users can update own sent emails"
  on public.sent_emails for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Users can delete own sent emails"
  on public.sent_emails for delete
  using (auth.uid() = user_id);
