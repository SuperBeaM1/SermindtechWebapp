-- Receipts: every payment gets a receipt number when the money enters the platform.
-- Same model as earlier migrations: RLS on, server-only access via service_role. Safe to run more than once.

create sequence if not exists public.receipt_no_seq;
grant usage, select on sequence public.receipt_no_seq to service_role;

alter table public.payments add column if not exists receipt_no text unique;
alter table public.payments add column if not exists quote_id uuid references public.job_quotes (id);
alter table public.payments add column if not exists refunded_at timestamptz;

-- RC-YYYY-NNNNNN: at least 6 digits, never cut.
create or replace function public.next_receipt_no(p_at timestamptz)
returns text
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_seq bigint := nextval('public.receipt_no_seq');
begin
  return 'RC-' || extract(year from p_at)::int || '-' || lpad(v_seq::text, greatest(6, length(v_seq::text)), '0');
end;
$$;
revoke execute on function public.next_receipt_no(timestamptz) from public, anon, authenticated;
grant execute on function public.next_receipt_no(timestamptz) to service_role;

-- Backfill payments made before receipts existed, oldest first.
do $$
declare
  r record;
begin
  for r in select job_id, created_at from public.payments where receipt_no is null order by created_at, job_id loop
    update public.payments set receipt_no = public.next_receipt_no(r.created_at) where job_id = r.job_id;
  end loop;
end;
$$;

update public.payments p set quote_id = o.quote_id
from public.job_offers o
where p.quote_id is null and o.job_id = p.job_id and o.technician_id = p.technician_id
  and o.status = 'accepted' and o.quote_id is not null;

update public.payments set refunded_at = created_at where status = 'refunded' and refunded_at is null;

-- Stamp the refund time whichever code path refunds the payment.
create or replace function public.payments_refunded_at()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if new.status = 'refunded' and old.status is distinct from 'refunded' then
    new.refunded_at := now();
  end if;
  return new;
end;
$$;
drop trigger if exists payments_refunded_at on public.payments;
create trigger payments_refunded_at before update of status on public.payments
  for each row execute function public.payments_refunded_at();

-- Same as before, plus the receipt number and the accepted quote.
create or replace function public.pay_for_job(p_job_id uuid, p_customer_id uuid, p_fee_rate numeric)
returns int
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_tech uuid;
  v_amount int;
  v_parts int;
  v_quote uuid;
begin
  select assigned_technician_id into v_tech from public.jobs
  where id = p_job_id and customer_id = p_customer_id and status = 'assigned'
  for update;
  if v_tech is null then
    return null;
  end if;
  if exists (select 1 from public.payments where job_id = p_job_id) then
    return null;
  end if;
  select price, parts_total, quote_id into v_amount, v_parts, v_quote from public.job_offers
  where job_id = p_job_id and technician_id = v_tech and status = 'accepted';
  if v_amount is null then
    return null;
  end if;
  insert into public.payments (job_id, customer_id, technician_id, amount, fee, receipt_no, quote_id)
  values (p_job_id, p_customer_id, v_tech, v_amount, round((v_amount - v_parts) * p_fee_rate)::int,
          public.next_receipt_no(now()), v_quote);
  return v_amount;
end;
$$;

revoke execute on function public.pay_for_job(uuid, uuid, numeric) from public, anon, authenticated;
grant execute on function public.pay_for_job(uuid, uuid, numeric) to service_role;
