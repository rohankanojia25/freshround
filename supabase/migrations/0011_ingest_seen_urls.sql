-- Freshround: remember news articles the startup feed already checked and rejected,
-- so each ingest run moves on to new articles instead of re-checking the same ones.
create table if not exists public.ingest_seen_urls (
  url text primary key,
  seen_at timestamptz not null default now()
);

alter table public.ingest_seen_urls enable row level security;
-- No policies: only the server (service role) reads and writes this table.

grant select, insert, update on public.ingest_seen_urls to service_role;
