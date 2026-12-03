-- 1) Technician payout bank account; withdrawals snapshot the account at request time.
-- 2) Account closure: user closes their own account; personal data is purged 90 days later
--    (financial records stay, linked to an anonymised user row).
-- Same model as earlier migrations: RLS on with no policies, server-only access via service_role.

create table public.payout_accounts (
  technician_id uuid primary key references public.app_users (id) on delete cascade,
  bank_code text not null check (char_length(bank_code) between 2 and 10),
  account_number text not null check (account_number ~ '^[0-9]{10,15}$'),
  account_name text not null check (char_length(account_name) between 2 and 100),
  updated_at timestamptz not null default now()
);
alter table public.payout_accounts enable row level security;
grant select, insert, update, delete on public.payout_accounts to service_role;

alter table public.withdrawals add column if not exists bank_code text;
alter table public.withdrawals add column if not exists account_number text;
alter table public.withdrawals add column if not exists account_name text;

-- Closed and purged accounts. A purged user keeps its row (for payments and reviews) with no phone.
alter table public.app_users add column if not exists closed_at timestamptz;
alter table public.app_users add column if not exists purged_at timestamptz;
alter table public.app_users alter column phone drop not null;
create index if not exists app_users_closed_at_idx on public.app_users (closed_at) where closed_at is not null and purged_at is null;

-- Withdrawal now requires a payout account and copies it onto the request.
create or replace function public.request_withdrawal(p_technician_id uuid, p_amount int)
returns boolean
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_earned bigint;
  v_out bigint;
  v_acc public.payout_accounts%rowtype;
begin
  perform 1 from public.technician_profiles where user_id = p_technician_id for update;
  if not found or p_amount <= 0 then
    return false;
  end if;
  select * into v_acc from public.payout_accounts where technician_id = p_technician_id;
  if not found then
    return false;
  end if;
  select coalesce(sum(amount - fee), 0) into v_earned
  from public.payments where technician_id = p_technician_id and status = 'released';
  select coalesce(sum(amount), 0) into v_out
  from public.withdrawals where technician_id = p_technician_id and status in ('requested', 'paid');
  if p_amount > v_earned - v_out then
    return false;
  end if;
  insert into public.withdrawals (technician_id, amount, bank_code, account_number, account_name)
  values (p_technician_id, p_amount, v_acc.bank_code, v_acc.account_number, v_acc.account_name);
  return true;
end;
$$;

-- User closes their own account. Returns 'ok', or why it cannot close yet:
-- 'not_found', 'active_jobs' (assigned job as customer or technician), 'balance' (technician money not withdrawn).
create or replace function public.close_account(p_user_id uuid)
returns text
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_earned bigint;
  v_out bigint;
begin
  perform 1 from public.app_users where id = p_user_id and closed_at is null for update;
  if not found then
    return 'not_found';
  end if;
  -- Same lock as request_withdrawal, so a withdrawal cannot slip in between the checks.
  perform 1 from public.technician_profiles where user_id = p_user_id for update;

  if exists (
    select 1 from public.jobs
    where status = 'assigned' and (customer_id = p_user_id or assigned_technician_id = p_user_id)
  ) then
    return 'active_jobs';
  end if;

  select coalesce(sum(amount - fee), 0) into v_earned
  from public.payments where technician_id = p_user_id and status in ('held', 'released');
  select coalesce(sum(amount), 0) into v_out
  from public.withdrawals where technician_id = p_user_id and status = 'paid';
  if v_earned - v_out > 0 then
    return 'balance';
  end if;

  update public.jobs set status = 'cancelled' where customer_id = p_user_id and status = 'open';
  delete from public.job_offers where technician_id = p_user_id and status = 'pending';
  update public.app_users set closed_at = now() where id = p_user_id;
  return 'ok';
end;
$$;

revoke execute on function public.close_account(uuid) from public, anon, authenticated;
grant execute on function public.close_account(uuid) to service_role;
