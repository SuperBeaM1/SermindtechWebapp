-- Record when each user accepted the terms and privacy policy, and which version.
alter table public.app_users add column if not exists terms_accepted_at timestamptz;
alter table public.app_users add column if not exists terms_version text check (char_length(terms_version) <= 20);
