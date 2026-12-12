-- Fixes from the admin-dispatch review. Safe to run more than once.

-- Lock the job first, then read the offer, so a quote replaced while we waited is seen as replaced.
create or replace function public.accept_offer(p_offer_id uuid, p_customer_id uuid)
returns boolean
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_job uuid;
  v_tech uuid;
begin
  select o.job_id into v_job from public.job_offers o where o.id = p_offer_id;
  if v_job is null then
    return false;
  end if;

  perform 1 from public.jobs j
  where j.id = v_job and j.customer_id = p_customer_id and j.status in ('open', 'quoted')
  for update;
  if not found then
    return false;
  end if;

  select o.technician_id into v_tech from public.job_offers o
  where o.id = p_offer_id and o.status = 'pending';
  if v_tech is null then
    return false;
  end if;

  update public.jobs set status = 'assigned', assigned_technician_id = v_tech where id = v_job;
  update public.job_offers set status = case when id = p_offer_id then 'accepted' else 'rejected' end
  where job_id = v_job;
  return true;
end;
$$;

revoke execute on function public.accept_offer(uuid, uuid) from public, anon, authenticated;
grant execute on function public.accept_offer(uuid, uuid) to service_role;

-- Every quote gets a fresh offer id, so a customer holding an old page cannot accept a changed price.
create or replace function public.admin_quote(
  p_job_id uuid,
  p_technician_id uuid,
  p_service_price int,
  p_travel_km numeric,
  p_travel_fee int,
  p_admin_id uuid
)
returns boolean
language plpgsql
security invoker
set search_path = ''
as $$
begin
  perform 1 from public.jobs
  where id = p_job_id and status in ('open', 'quoted')
  for update;
  if not found then
    return false;
  end if;

  update public.job_offers set status = 'rejected'
  where job_id = p_job_id and status = 'pending' and technician_id <> p_technician_id;

  delete from public.job_offers where job_id = p_job_id and technician_id = p_technician_id;

  insert into public.job_offers (job_id, technician_id, price, message, status, service_price, travel_km, travel_fee, quoted_by)
  values (p_job_id, p_technician_id, p_service_price + p_travel_fee, '', 'pending', p_service_price, p_travel_km, p_travel_fee, p_admin_id);

  update public.jobs set status = 'quoted', quote_reject_reason = null where id = p_job_id;
  return true;
end;
$$;

revoke execute on function public.admin_quote(uuid, uuid, int, numeric, int, uuid) from public, anon, authenticated;
grant execute on function public.admin_quote(uuid, uuid, int, numeric, int, uuid) to service_role;

-- Customer sends a quote back to the admins. Returns the technicians whose quote was withdrawn,
-- or null when the job is not this customer's quoted job.
create or replace function public.reject_quote(p_job_id uuid, p_customer_id uuid, p_reason text)
returns uuid[]
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_techs uuid[];
begin
  perform 1 from public.jobs
  where id = p_job_id and customer_id = p_customer_id and status = 'quoted'
  for update;
  if not found then
    return null;
  end if;

  update public.jobs set status = 'open', quote_reject_reason = p_reason where id = p_job_id;

  with r as (
    update public.job_offers set status = 'rejected'
    where job_id = p_job_id and status = 'pending'
    returning technician_id
  )
  select coalesce(array_agg(technician_id), '{}') into v_techs from r;
  return v_techs;
end;
$$;

revoke execute on function public.reject_quote(uuid, uuid, text) from public, anon, authenticated;
grant execute on function public.reject_quote(uuid, uuid, text) to service_role;
