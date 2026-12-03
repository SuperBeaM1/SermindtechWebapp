-- Refunds and disputes for assigned jobs.
-- Customer can cancel an assigned job before paying. Once paid, either party can open a dispute;
-- an admin resolves it by refunding the customer or releasing the money to the technician.
-- Every money-changing step locks the job row first so concurrent requests cannot both succeed.

create table public.job_disputes (
  job_id uuid primary key references public.jobs (id) on delete cascade,
  opened_by uuid not null references public.app_users (id) on delete cascade,
  reason text not null check (char_length(reason) between 10 and 1000),
  status text not null default 'open' check (status in ('open', 'refunded', 'released')),
  note text not null default '' check (char_length(note) <= 300),
  created_at timestamptz not null default now(),
  resolved_at timestamptz
);
create index job_disputes_status_idx on public.job_disputes (status, created_at);
create index job_disputes_opened_by_idx on public.job_disputes (opened_by);

alter table public.job_disputes enable row level security;
grant select, insert, update, delete on public.job_disputes to service_role;

-- Customer pays for the accepted offer. Locks the job so it cannot race with cancel_assigned_job.
create or replace function public.pay_for_job(p_job_id uuid, p_customer_id uuid, p_fee_rate numeric)
returns int
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_tech uuid;
  v_amount int;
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
  select price into v_amount from public.job_offers
  where job_id = p_job_id and technician_id = v_tech and status = 'accepted';
  if v_amount is null then
    return null;
  end if;
  insert into public.payments (job_id, customer_id, technician_id, amount, fee)
  values (p_job_id, p_customer_id, v_tech, v_amount, round(v_amount * p_fee_rate)::int);
  return v_amount;
end;
$$;

-- Customer cancels an assigned job that has not been paid yet.
create or replace function public.cancel_assigned_job(p_job_id uuid, p_customer_id uuid)
returns boolean
language plpgsql
security invoker
set search_path = ''
as $$
begin
  perform 1 from public.jobs
  where id = p_job_id and customer_id = p_customer_id and status = 'assigned'
  for update;
  if not found then
    return false;
  end if;
  if exists (select 1 from public.payments where job_id = p_job_id) then
    return false;
  end if;
  update public.jobs set status = 'cancelled' where id = p_job_id;
  return true;
end;
$$;

-- Customer or assigned technician opens a dispute on a paid, assigned job.
create or replace function public.open_dispute(p_job_id uuid, p_user_id uuid, p_reason text)
returns boolean
language plpgsql
security invoker
set search_path = ''
as $$
begin
  perform 1 from public.jobs
  where id = p_job_id and status = 'assigned'
    and (customer_id = p_user_id or assigned_technician_id = p_user_id)
  for update;
  if not found then
    return false;
  end if;
  if not exists (select 1 from public.payments where job_id = p_job_id and status = 'held') then
    return false;
  end if;
  insert into public.job_disputes (job_id, opened_by, reason)
  values (p_job_id, p_user_id, p_reason)
  on conflict (job_id) do nothing;
  return found;
end;
$$;

-- Admin decision: refund the customer (job cancelled) or release to the technician (job completed).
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
    update public.payments set status = 'released', released_at = now() where job_id = p_job_id and status = 'held';
    update public.jobs set status = 'completed' where id = p_job_id;
  end if;
  return true;
end;
$$;

-- Customer confirms completion: only when paid; releases the held payment and closes any open dispute.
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
  update public.job_disputes set status = 'released', note = 'ลูกค้ายืนยันว่างานเสร็จ', resolved_at = now()
  where job_id = p_job_id and status = 'open';
  return true;
end;
$$;

revoke execute on function public.pay_for_job(uuid, uuid, numeric) from public, anon, authenticated;
grant execute on function public.pay_for_job(uuid, uuid, numeric) to service_role;
revoke execute on function public.cancel_assigned_job(uuid, uuid) from public, anon, authenticated;
grant execute on function public.cancel_assigned_job(uuid, uuid) to service_role;
revoke execute on function public.open_dispute(uuid, uuid, text) from public, anon, authenticated;
grant execute on function public.open_dispute(uuid, uuid, text) to service_role;
revoke execute on function public.resolve_dispute(uuid, boolean, text) from public, anon, authenticated;
grant execute on function public.resolve_dispute(uuid, boolean, text) to service_role;
