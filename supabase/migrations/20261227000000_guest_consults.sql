-- Guest consults: a customer leaves a name, phone and short description without signing in.
-- The admin calls back, then helps them register when the job goes ahead.
-- Same model as earlier migrations: RLS on, server-only access via service_role. Safe to run more than once.

create table if not exists public.guest_consults (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 60),
  phone text not null check (phone ~ '^0[689][0-9]{8}$'),
  category text not null,
  description text not null check (char_length(description) between 10 and 1000),
  status text not null default 'new' check (status in ('new', 'contacted', 'closed')),
  created_at timestamptz not null default now(),
  responded_at timestamptz,
  handled_by uuid references public.app_users (id) on delete set null
);

create index if not exists guest_consults_open_idx on public.guest_consults (created_at) where status <> 'closed';
create index if not exists guest_consults_phone_idx on public.guest_consults (phone, created_at desc);

alter table public.guest_consults enable row level security;
grant select, insert, update, delete on public.guest_consults to service_role;
