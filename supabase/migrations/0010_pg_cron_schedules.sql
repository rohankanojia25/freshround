-- Freshround: schedule hourly jobs via Supabase pg_cron + pg_net + Vault
-- Replace [YOUR-DOMAIN] with your deployed Vercel domain before running.

create extension if not exists pg_cron with schema extensions;
create extension if not exists pg_net with schema extensions;

-- Unschedule existing jobs if re-running this migration
select cron.unschedule(jobname)
from cron.job
where jobname in ('freshround-match', 'freshround-followups');

select cron.schedule(
  'freshround-match',
  '5 * * * *',
  $$
  select net.http_post(
    url := 'https://[YOUR-DOMAIN]/api/cron/match',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'Authorization', 'Bearer ' || (
        select decrypted_secret
        from vault.decrypted_secrets
        where name = 'cron_secret'
        limit 1
      )
    ),
    body := '{}'::jsonb
  );
  $$
);

select cron.schedule(
  'freshround-followups',
  '20 * * * *',
  $$
  select net.http_post(
    url := 'https://[YOUR-DOMAIN]/api/cron/followups',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'Authorization', 'Bearer ' || (
        select decrypted_secret
        from vault.decrypted_secrets
        where name = 'cron_secret'
        limit 1
      )
    ),
    body := '{}'::jsonb
  );
  $$
);
