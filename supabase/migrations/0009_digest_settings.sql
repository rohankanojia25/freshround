-- Freshround: daily digest notification preferences on profiles
alter table public.profiles
  add column if not exists digest_enabled boolean not null default true,
  add column if not exists digest_hour int not null default 8 check (digest_hour >= 0 and digest_hour <= 23),
  add column if not exists digest_weekends boolean not null default false,
  add column if not exists last_digest_sent_at timestamptz;
