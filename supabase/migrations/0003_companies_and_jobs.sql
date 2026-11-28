-- Freshround: companies, company_events, job_runs
create table if not exists public.companies (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  domain text unique not null,
  description text not null default '',
  stage text not null default 'unknown',
  amount_raised text,
  funding_date date,
  location text not null default '',
  remote_friendly boolean not null default false,
  industries text[] not null default '{}',
  hiring_signals text[] not null default '{}',
  source_urls text[] not null default '{}',
  last_seen_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

create index if not exists idx_companies_last_seen on public.companies (last_seen_at desc);

alter table public.companies enable row level security;

create policy "Authenticated users can read companies"
  on public.companies for select
  to authenticated
  using (true);

create table if not exists public.company_events (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  type text not null check (type in ('funding', 'launch', 'hiring')),
  title text not null,
  url text unique not null,
  date timestamptz not null default now(),
  raw_text text not null default '',
  created_at timestamptz not null default now()
);

create index if not exists idx_company_events_company on public.company_events (company_id, date desc);

alter table public.company_events enable row level security;

create policy "Authenticated users can read company events"
  on public.company_events for select
  to authenticated
  using (true);

create table if not exists public.job_runs (
  id uuid primary key default gen_random_uuid(),
  job text not null,
  started_at timestamptz not null default now(),
  finished_at timestamptz,
  counts jsonb not null default '{}'::jsonb,
  errors jsonb not null default '[]'::jsonb
);

alter table public.job_runs enable row level security;
-- No authenticated/anon policies on job_runs: service_role only.
