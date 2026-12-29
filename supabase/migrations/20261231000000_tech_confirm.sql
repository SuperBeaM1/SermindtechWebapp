-- The technician an admin picks accepts or declines before the customer sees the quote.
-- A job stays 'open' while the technician decides, and becomes 'quoted' once they accept.

alter table public.job_offers add column if not exists tech_accepted_at timestamptz;

alter table public.jobs
  add column if not exists tech_decline_reason text check (char_length(tech_decline_reason) <= 500),
  add column if not exists tech_declined_by uuid references public.app_users (id) on delete set null;

-- Quotes already waiting for a customer keep working: their technician counts as accepted.
update public.job_offers o set tech_accepted_at = now()
from public.jobs j
where j.id = o.job_id and j.status = 'quoted' and o.status = 'pending' and o.quoted_by is not null and o.tech_accepted_at is null;

create or replace function public.admin_quote(
  p_job_id uuid,
  p_technician_id uuid,
  p_service_price int,
  p_travel_km numeric,
  p_travel_fee int,
  p_parts jsonb,
  p_parts_total int,
  p_fee int,
  p_source text,
  p_catalog_service_id uuid,
  p_admin_id uuid
)
returns text
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_seq bigint;
  v_version int;
  v_quote uuid;
  v_no text;
begin
  perform 1 from public.jobs
  where id = p_job_id and status in ('open', 'quoted')
  for update;
  if not found then
    return null;
  end if;

  update public.job_quotes set status = 'superseded' where job_id = p_job_id and status = 'pending';

  select coalesce(max(version), 0) + 1 into v_version from public.job_quotes where job_id = p_job_id;
  -- At least 6 digits, never cut: lpad would truncate numbers past 999,999 and repeat quote numbers.
  v_seq := nextval('public.quote_no_seq');
  v_no := 'QT-' || public.th_year(now()) || '-' || lpad(v_seq::text, greatest(6, length(v_seq::text)), '0');

  insert into public.job_quotes (
    job_id, version, quote_no, technician_id, source, catalog_service_id, service_price,
    travel_km, travel_fee, parts, parts_total, total, fee, created_by
  ) values (
    p_job_id, v_version, v_no, p_technician_id, p_source, p_catalog_service_id, p_service_price,
    p_travel_km, p_travel_fee, p_parts, p_parts_total, p_service_price + p_travel_fee + p_parts_total, p_fee, p_admin_id
  ) returning id into v_quote;

  update public.job_offers set status = 'rejected'
  where job_id = p_job_id and status = 'pending' and technician_id <> p_technician_id;

  delete from public.job_offers where job_id = p_job_id and technician_id = p_technician_id;

  insert into public.job_offers (
    job_id, technician_id, price, message, status, service_price, travel_km, travel_fee, quoted_by, parts, parts_total, quote_id
  ) values (
    p_job_id, p_technician_id, p_service_price + p_travel_fee + p_parts_total, '', 'pending', p_service_price,
    p_travel_km, p_travel_fee, p_admin_id, p_parts, p_parts_total, v_quote
  );

  -- Every new quote waits for its technician first, even a re-quote of a job the customer was already looking at.
  update public.jobs
  set status = 'open', quote_reject_reason = null, tech_decline_reason = null, tech_declined_by = null
  where id = p_job_id;
  return v_no;
end;
$$;

revoke execute on function public.admin_quote(uuid, uuid, int, numeric, int, jsonb, int, int, text, uuid, uuid) from public, anon, authenticated;
grant execute on function public.admin_quote(uuid, uuid, int, numeric, int, jsonb, int, int, text, uuid, uuid) to service_role;

-- The technician's answer. Accept: the customer can now see the quote. Decline: the job goes back to the admins.
create or replace function public.tech_respond_offer(p_job_id uuid, p_technician_id uuid, p_accept boolean, p_reason text)
returns boolean
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_offer uuid;
  v_quote uuid;
begin
  perform 1 from public.jobs where id = p_job_id and status = 'open' for update;
  if not found then
    return false;
  end if;

  select o.id, o.quote_id into v_offer, v_quote from public.job_offers o
  where o.job_id = p_job_id and o.technician_id = p_technician_id and o.status = 'pending'
    and o.quoted_by is not null and o.tech_accepted_at is null;
  if v_offer is null then
    return false;
  end if;

  if p_accept then
    update public.job_offers set tech_accepted_at = now() where id = v_offer;
    update public.jobs set status = 'quoted' where id = p_job_id;
  else
    if p_reason is null or char_length(btrim(p_reason)) < 5 or char_length(p_reason) > 500 then
      return false;
    end if;
    update public.job_offers set status = 'rejected' where id = v_offer;
    if v_quote is not null then
      update public.job_quotes set status = 'withdrawn' where id = v_quote and status = 'pending';
    end if;
    update public.jobs set tech_decline_reason = btrim(p_reason), tech_declined_by = p_technician_id where id = p_job_id;
  end if;
  return true;
end;
$$;

revoke execute on function public.tech_respond_offer(uuid, uuid, boolean, text) from public, anon, authenticated;
grant execute on function public.tech_respond_offer(uuid, uuid, boolean, text) to service_role;

-- The customer can only take an admin quote its technician has accepted.
create or replace function public.accept_offer(p_offer_id uuid, p_customer_id uuid)
returns boolean
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_job uuid;
  v_tech uuid;
  v_quote uuid;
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

  select o.technician_id, o.quote_id into v_tech, v_quote from public.job_offers o
  where o.id = p_offer_id and o.status = 'pending' and (o.quoted_by is null or o.tech_accepted_at is not null);
  if v_tech is null then
    return false;
  end if;

  update public.jobs set status = 'assigned', assigned_technician_id = v_tech where id = v_job;
  update public.job_offers set status = case when id = p_offer_id then 'accepted' else 'rejected' end
  where job_id = v_job;
  if v_quote is not null then
    update public.job_quotes set status = 'accepted' where id = v_quote;
  end if;
  return true;
end;
$$;

revoke execute on function public.accept_offer(uuid, uuid) from public, anon, authenticated;
grant execute on function public.accept_offer(uuid, uuid) to service_role;
