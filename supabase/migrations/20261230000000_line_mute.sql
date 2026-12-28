-- Which notification kinds a user does NOT want pushed to LINE. Web notifications are always kept.
alter table public.app_users
  add column if not exists line_mute text[] not null default '{}';

alter table public.app_users drop constraint if exists app_users_line_mute_check;
alter table public.app_users add constraint app_users_line_mute_check
  check (line_mute <@ array['messages', 'jobs', 'payments', 'admin']::text[]);
