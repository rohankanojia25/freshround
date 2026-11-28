This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.

## Scheduled Jobs (Vercel Hobby + Supabase `pg_cron`)

Vercel Hobby limits `vercel.json` to daily cron jobs, so `vercel.json` only schedules the daily `/api/cron/ingest` job (`0 1 * * *`). Hourly matching (`/api/cron/match`) and follow-ups (`/api/cron/followups`) are scheduled in Supabase using `pg_cron` + `pg_net` + Supabase Vault.

### 1. Store `CRON_SECRET` in Supabase Vault
In the Supabase SQL Editor, store the same `CRON_SECRET` value configured in Vercel:

```sql
select vault.create_secret('YOUR_CRON_SECRET', 'cron_secret');
```

### 2. Run the schedule migration
Replace `[YOUR-DOMAIN]` in `supabase/migrations/0010_pg_cron_schedules.sql` with your production domain, then run the SQL in the Supabase SQL Editor (or via `supabase db push`).

### 3. Check cron runs
```sql
select * from cron.job_run_details order by start_time desc limit 20;
```
Application-level counts and errors are also logged to `public.job_runs` and visible on `/admin`.

### 4. Pause or unschedule a job
```sql
select cron.unschedule('freshround-match');
select cron.unschedule('freshround-followups');
```
