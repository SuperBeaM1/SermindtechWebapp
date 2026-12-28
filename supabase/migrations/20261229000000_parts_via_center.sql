-- Parts money now stays with the center, which buys the parts and gets the bill in the customer's name.
-- It no longer goes to the technician's wallet. Rows paid before this keep to_center = false.

alter table public.payments add column if not exists to_center boolean not null default false;
alter table public.payments add column if not exists center_note text;
create index if not exists payments_center_held_idx on public.payments (created_at) where to_center and status = 'held';

-- First transfer: labor deposit for the technician; parts held by the center until it buys them.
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
    insert into public.payments (job_id, customer_id, technician_id, amount, fee, fee_rate, transfer, kind, quote_id, to_center)
    values (p_job_id, p_customer_id, v_tech, v_parts, 0, v_rate, 'deposit', 'parts', v_quote, true);
  end if;
  return v_no;
end;
$$;
revoke execute on function public.pay_deposit(uuid, uuid) from public, anon, authenticated;
grant execute on function public.pay_deposit(uuid, uuid) to service_role;

-- Customer confirms completion: releases the technician's held money only. Parts wait for the center.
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
  update public.payments set status = 'released', released_at = now()
  where job_id = p_job_id and status = 'held' and not to_center;
  update public.job_disputes set status = 'released', note = 'ลูกค้ายืนยันว่างานเสร็จ', resolved_at = now()
  where job_id = p_job_id and status = 'open';
  return true;
end;
$$;
revoke execute on function public.complete_job(uuid, uuid) from public, anon, authenticated;
grant execute on function public.complete_job(uuid, uuid) to service_role;

-- Admin settles a dispute. A refund returns everything still held, parts not yet bought included.
-- A release pays the technician; parts still wait for the center.
create or replace function public.resolve_dispute(p_job_id uuid, p_refund boolean, p_note text)
returns boolean
language plpgsql
security invoker
set search_path = ''
as $$
begin
  perform 1 from public.jobs where id = p_job_id and status = 'assigned' for update;
  if not found then
    return false;
  end if;
  update public.job_disputes
  set status = case when p_refund then 'refunded' else 'released' end, note = p_note, resolved_at = now()
  where job_id = p_job_id and status = 'open';
  if not found then
    return false;
  end if;
  if p_refund then
    update public.payments set status = 'refunded' where job_id = p_job_id and status = 'held';
    update public.jobs set status = 'cancelled' where id = p_job_id;
  else
    update public.payments set status = 'released', released_at = now()
    where job_id = p_job_id and status = 'held' and not to_center;
    update public.jobs set status = 'completed' where id = p_job_id;
  end if;
  return true;
end;
$$;
revoke execute on function public.resolve_dispute(uuid, boolean, text) from public, anon, authenticated;
grant execute on function public.resolve_dispute(uuid, boolean, text) to service_role;
