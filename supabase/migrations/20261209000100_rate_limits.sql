-- Per-IP request limits (fixed window) for endpoints that send email or check passwords.
-- Same model as earlier migrations: RLS on with no policies, server-only access via service_role.

create table if not exists public.rate_limits (
  key          text primary key,            -- e.g. "otp:203.0.113.7", "login:203.0.113.7"
  hits         integer not null default 1 check (hits >= 0),
  window_start timestamptz not null default now()
);

alter table public.rate_limits enable row level security;
grant select, insert, update, delete on public.rate_limits to service_role;

-- Counts one hit for p_key and returns the hits in the current window (a new window starts
-- once the old one is older than p_window). Atomic, so parallel requests cannot slip past.
create or replace function public.hit_rate_limit(p_key text, p_window_seconds integer)
returns integer
language sql
security invoker
set search_path = ''
as $$
  insert into public.rate_limits as r (key, hits, window_start)
  values (p_key, 1, now())
  on conflict (key) do update set
    hits = case when r.window_start < now() - make_interval(secs => p_window_seconds) then 1 else r.hits + 1 end,
    window_start = case when r.window_start < now() - make_interval(secs => p_window_seconds) then now() else r.window_start end
  returning hits;
$$;

revoke execute on function public.hit_rate_limit(text, integer) from public, anon, authenticated;
grant execute on function public.hit_rate_limit(text, integer) to service_role;
