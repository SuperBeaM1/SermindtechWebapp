-- Quote numbers keep every digit after 999,999 (lpad used to cut them). Safe to run more than once.

-- Returns the new quote number, or null when the job is no longer open or quoted.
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
  v_no := 'QT-' || extract(year from now())::int || '-' || lpad(v_seq::text, greatest(6, length(v_seq::text)), '0');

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

  update public.jobs set status = 'quoted', quote_reject_reason = null where id = p_job_id;
  return v_no;
end;
$$;

revoke execute on function public.admin_quote(uuid, uuid, int, numeric, int, jsonb, int, int, text, uuid, uuid) from public, anon, authenticated;
grant execute on function public.admin_quote(uuid, uuid, int, numeric, int, jsonb, int, int, text, uuid, uuid) to service_role;
