-- Platform features: account bans, technician ID verification, notifications,
-- simulated escrow payments, technician wallet withdrawals.
-- Same model as earlier migrations: RLS on with no policies, server-only access via service_role.

alter table public.app_users add column if not exists banned_at timestamptz;
alter table public.technician_profiles add column if not exists verified_at timestamptz;

-- Technician submits an ID document; an admin approves or rejects it.
create table public.verification_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.app_users (id) on delete cascade,
  upload_id uuid not null references public.uploads (id) on delete cascade,
  doc_type text not null check (doc_type in ('student_card', 'national_id', 'professional_license')),
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  note text not null default '' check (char_length(note) <= 300),
  created_at timestamptz not null default now(),
  reviewed_at timestamptz
);
create unique index verification_requests_one_pending_idx on public.verification_requests (user_id) where status = 'pending';
create index verification_requests_user_id_idx on public.verification_requests (user_id, created_at desc);
create index verification_requests_status_idx on public.verification_requests (status, created_at);
create index verification_requests_upload_id_idx on public.verification_requests (upload_id);

create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.app_users (id) on delete cascade,
  title text not null check (char_length(title) between 1 and 120),
  body text not null default '' check (char_length(body) <= 300),
  href text not null default '' check (char_length(href) <= 200),
  read_at timestamptz,
  created_at timestamptz not null default now()
);
create index notifications_user_id_idx on public.notifications (user_id, created_at desc);
create index notifications_unread_idx on public.notifications (user_id) where read_at is null;

-- Simulated escrow: customer pays after choosing a technician; released to the technician on completion.
create table public.payments (
  job_id uuid primary key references public.jobs (id) on delete cascade,
  customer_id uuid not null references public.app_users (id) on delete cascade,
  technician_id uuid not null references public.app_users (id) on delete cascade,
  amount int not null check (amount > 0),
  fee int not null check (fee >= 0 and fee <= amount),
  status text not null default 'held' check (status in ('held', 'released', 'refunded')),
  created_at timestamptz not null default now(),
  released_at timestamptz
);
create index payments_technician_id_idx on public.payments (technician_id, status);
create index payments_customer_id_idx on public.payments (customer_id);

create table public.withdrawals (
  id uuid primary key default gen_random_uuid(),
  technician_id uuid not null references public.app_users (id) on delete cascade,
  amount int not null check (amount > 0),
  status text not null default 'requested' check (status in ('requested', 'paid', 'rejected')),
  created_at timestamptz not null default now(),
  processed_at timestamptz
);
create index withdrawals_technician_id_idx on public.withdrawals (technician_id, created_at desc);
create index withdrawals_status_idx on public.withdrawals (status, created_at);

alter table public.verification_requests enable row level security;
alter table public.notifications enable row level security;
alter table public.payments enable row level security;
alter table public.withdrawals enable row level security;

grant select, insert, update, delete on
  public.verification_requests, public.notifications, public.payments, public.withdrawals
to service_role;

-- Customer confirms completion: only when paid; releases the held payment. Atomic.
create or replace function public.complete_job(p_job_id uuid, p_customer_id uuid)
returns boolean
language plpgsql
security invoker
set search_path = ''
as $$
begin
  update public.jobs set status = 'completed'
  where id = p_job_id and customer_id = p_customer_id and status = 'assigned'
    and exists (select 1 from public.payments p where p.job_id = p_job_id and p.status = 'held');
  if not found then
    return false;
  end if;
  update public.payments set status = 'released', released_at = now() where job_id = p_job_id;
  return true;
end;
$$;

-- Technician requests a withdrawal; checks the available balance under a per-technician lock.
create or replace function public.request_withdrawal(p_technician_id uuid, p_amount int)
returns boolean
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_earned bigint;
  v_out bigint;
begin
  perform 1 from public.technician_profiles where user_id = p_technician_id for update;
  if not found or p_amount <= 0 then
    return false;
  end if;
  select coalesce(sum(amount - fee), 0) into v_earned
  from public.payments where technician_id = p_technician_id and status = 'released';
  select coalesce(sum(amount), 0) into v_out
  from public.withdrawals where technician_id = p_technician_id and status in ('requested', 'paid');
  if p_amount > v_earned - v_out then
    return false;
  end if;
  insert into public.withdrawals (technician_id, amount) values (p_technician_id, p_amount);
  return true;
end;
$$;

revoke execute on function public.complete_job(uuid, uuid) from public, anon, authenticated;
grant execute on function public.complete_job(uuid, uuid) to service_role;
revoke execute on function public.request_withdrawal(uuid, int) from public, anon, authenticated;
grant execute on function public.request_withdrawal(uuid, int) to service_role;
