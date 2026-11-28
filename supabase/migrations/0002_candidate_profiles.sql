-- Freshround: candidate_profiles + private resumes Storage bucket
create table if not exists public.candidate_profiles (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  resume_storage_path text,
  raw_text text not null default '',
  profile_json jsonb not null default '{}'::jsonb,
  preferences_json jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

alter table public.candidate_profiles enable row level security;

create policy "Users can view own candidate profile"
  on public.candidate_profiles for select
  using (auth.uid() = user_id);

create policy "Users can insert own candidate profile"
  on public.candidate_profiles for insert
  with check (auth.uid() = user_id);

create policy "Users can update own candidate profile"
  on public.candidate_profiles for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Users can delete own candidate profile"
  on public.candidate_profiles for delete
  using (auth.uid() = user_id);

-- Private Storage bucket for uploaded resumes (PDF/DOCX)
insert into storage.buckets (id, name, public)
values ('resumes', 'resumes', false)
on conflict (id) do nothing;

create policy "Users can upload own resumes"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'resumes'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy "Users can read own resumes"
  on storage.objects for select
  to authenticated
  using (
    bucket_id = 'resumes'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy "Users can delete own resumes"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'resumes'
    and (storage.foldername(name))[1] = auth.uid()::text
  );
