-- Phase 3: the customer pays a deposit, then the balance. The center's share comes from labor only.
--   deposit transfer = ceil(labor / 2) + travel + parts  (parts are released to the technician at once)
--   balance transfer = the rest of the labor
--   center rate      = 20% until the promo end date (Bangkok), then 30%; locked when the deposit is paid
-- Jobs paid before this migration keep their single 'full' row and their 10% fee.
-- Same model as earlier migrations: RLS on, server-only access via service_role. Safe to run more than once.

-- payments: from one row per job to one row per (job, transfer, kind).
alter table public.payments add column if not exists id uuid not null default gen_random_uuid();
alter table public.payments add column if not exists transfer text not null default 'full';
alter table public.payments add column if not exists kind text not null default 'labor';
alter table public.payments add column if not exists fee_rate numeric(4, 3);
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'payments_transfer_check') then
    alter table public.payments add constraint payments_transfer_check check (transfer in ('full', 'deposit', 'balance'));
  end if;
  if not exists (select 1 from pg_constraint where conname = 'payments_kind_check') then
    alter table public.payments add constraint payments_kind_check check (kind in ('labor', 'parts'));
  end if;
  -- The primary key moves from job_id to id.
  if exists (
    select 1 from pg_constraint
    where conname = 'payments_pkey' and conrelid = 'public.payments'::regclass
      and pg_get_constraintdef(oid) = 'PRIMARY KEY (job_id)'
  ) then
    alter table public.payments drop constraint payments_pkey;
    alter table public.payments add constraint payments_pkey primary key (id);
  end if;
end;
$$;
create index if not exists payments_job_id_idx on public.payments (job_id);
create unique index if not exists payments_job_transfer_kind_key on public.payments (job_id, transfer, kind);

-- Which transfer a slip pays for.
alter table public.payment_slips add column if not exists transfer text not null default 'full';
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'payment_slips_transfer_check') then
    alter table public.payment_slips add constraint payment_slips_transfer_check check (transfer in ('full', 'deposit', 'balance'));
  end if;
end;
$$;

-- Admin-editable settings. Server-only.
create table if not exists public.platform_settings (
  key text primary key,
  value text not null,
  updated_at timestamptz not null default now()
);
alter table public.platform_settings enable row level security;
grant select, insert, update, delete on public.platform_settings to service_role;

-- Mirrors centerRate in src/lib/split.ts.
create or replace function public.center_fee_rate()
returns numeric
language sql
stable
security invoker
set search_path = ''
as $$
  select case
    when v ~ '^\d{4}-\d{2}-\d{2}$' and now() < ((v::date + 1)::timestamp at time zone 'Asia/Bangkok') then 0.2
    else 0.3
  end
  from (select (select value from public.platform_settings where key = 'fee_promo_until') as v) s;
$$;
revoke execute on function public.center_fee_rate() from public, anon, authenticated;
grant execute on function public.center_fee_rate() to service_role;

-- First transfer. Returns the receipt number, or null if the job is not ready or already has a deposit.
create or replace function public.pay_deposit(p_job_id uuid, p_customer_id uuid)
returns text
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_tech uuid;
  v_price int;
  v_travel int;
  v_parts int;
  v_quote uuid;
  v_labor int;
  v_dep int;
  v_rate numeric := public.center_fee_rate();
  v_no text;
begin
  select assigned_technician_id into v_tech from public.jobs
  where id = p_job_id and customer_id = p_customer_id and status = 'assigned'
  for update;
  if v_tech is null or exists (select 1 from public.payments where job_id = p_job_id) then
    return null;
  end if;
  select price, travel_fee, parts_total, quote_id into v_price, v_travel, v_parts, v_quote from public.job_offers
  where job_id = p_job_id and technician_id = v_tech and status = 'accepted';
  if v_price is null then
    return null;
  end if;
  v_labor := v_price - v_travel - v_parts;
  v_dep := ceil(v_labor / 2.0)::int;
  v_no := public.next_receipt_no(now());
  insert into public.payments (job_id, customer_id, technician_id, amount, fee, fee_rate, transfer, kind, receipt_no, quote_id)
  values (p_job_id, p_customer_id, v_tech, v_dep + v_travel, round(v_dep * v_rate)::int, v_rate, 'deposit', 'labor', v_no, v_quote);
  if v_parts > 0 then
    insert into public.payments (job_id, customer_id, technician_id, amount, fee, fee_rate, transfer, kind, quote_id, status, released_at)
    values (p_job_id, p_customer_id, v_tech, v_parts, 0, v_rate, 'deposit', 'parts', v_quote, 'released', now());
  end if;
  return v_no;
end;
$$;
revoke execute on function public.pay_deposit(uuid, uuid) from public, anon, authenticated;
grant execute on function public.pay_deposit(uuid, uuid) to service_role;

-- Second transfer, at the deposit's locked rate. Returns the receipt number, or null if not due.
create or replace function public.pay_balance(p_job_id uuid, p_customer_id uuid)
returns text
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_tech uuid;
  v_dep public.payments%rowtype;
  v_price int;
  v_travel int;
  v_parts int;
  v_bal int;
  v_no text;
begin
  select assigned_technician_id into v_tech from public.jobs
  where id = p_job_id and customer_id = p_customer_id and status = 'assigned'
  for update;
  if v_tech is null then
    return null;
  end if;
  select * into v_dep from public.payments
  where job_id = p_job_id and transfer = 'deposit' and kind = 'labor' and status = 'held';
  if v_dep.id is null or exists (select 1 from public.payments where job_id = p_job_id and transfer = 'balance') then
    return null;
  end if;
  select price, travel_fee, parts_total into v_price, v_travel, v_parts from public.job_offers
  where job_id = p_job_id and technician_id = v_tech and status = 'accepted';
  v_bal := (v_price - v_travel - v_parts) - (v_dep.amount - v_travel);
  if v_bal is null or v_bal <= 0 then
    return null;
  end if;
  v_no := public.next_receipt_no(now());
  insert into public.payments (job_id, customer_id, technician_id, amount, fee, fee_rate, transfer, kind, receipt_no, quote_id)
  values (p_job_id, p_customer_id, v_tech, v_bal, round(v_bal * v_dep.fee_rate)::int, v_dep.fee_rate, 'balance', 'labor', v_no, v_dep.quote_id);
  return v_no;
end;
$$;
revoke execute on function public.pay_balance(uuid, uuid) from public, anon, authenticated;
grant execute on function public.pay_balance(uuid, uuid) to service_role;

-- The customer confirms the job is done: everything must be paid (old full payment, or deposit + balance).
create or replace function public.complete_job(p_job_id uuid, p_customer_id uuid)
returns boolean
language plpgsql
security invoker
set search_path = ''
as $$
begin
  update public.jobs set status = 'completed'
  where id = p_job_id and customer_id = p_customer_id and status = 'assigned'
    and exists (select 1 from public.payments p where p.job_id = p_job_id and p.status = 'held' and p.kind = 'labor')
    and exists (select 1 from public.payments p where p.job_id = p_job_id and p.transfer in ('full', 'balance'));
  if not found then
    return false;
  end if;
  update public.payments set status = 'released', released_at = now() where job_id = p_job_id and status = 'held';
  update public.job_disputes set status = 'released', note = 'ลูกค้ายืนยันว่างานเสร็จ', resolved_at = now()
  where job_id = p_job_id and status = 'open';
  return true;
end;
$$;
revoke execute on function public.complete_job(uuid, uuid) from public, anon, authenticated;
grant execute on function public.complete_job(uuid, uuid) to service_role;

-- Replaced by pay_deposit / pay_balance.
drop function if exists public.pay_for_job(uuid, uuid, numeric);
