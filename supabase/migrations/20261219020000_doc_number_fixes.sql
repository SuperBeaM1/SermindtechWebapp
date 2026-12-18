-- Small fixes to quote and receipt numbers. Safe to run more than once.

-- Document year in Thai time (UTC+7): a payment at 01:00 on 1 January in Bangkok belongs to the new year.
create or replace function public.th_year(p_at timestamptz)
returns int
language sql
immutable
set search_path = ''
as $$ select extract(year from p_at at time zone 'Asia/Bangkok')::int $$;
revoke execute on function public.th_year(timestamptz) from public, anon, authenticated;
grant execute on function public.th_year(timestamptz) to service_role;

create or replace function public.next_receipt_no(p_at timestamptz)
returns text
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_seq bigint := nextval('public.receipt_no_seq');
begin
  return 'RC-' || public.th_year(p_at) || '-' || lpad(v_seq::text, greatest(6, length(v_seq::text)), '0');
end;
$$;

create index if not exists payments_quote_id_idx on public.payments (quote_id);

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

  update public.jobs set status = 'quoted', quote_reject_reason = null where id = p_job_id;
  return v_no;
end;
$$;

revoke execute on function public.admin_quote(uuid, uuid, int, numeric, int, jsonb, int, int, text, uuid, uuid) from public, anon, authenticated;
grant execute on function public.admin_quote(uuid, uuid, int, numeric, int, jsonb, int, int, text, uuid, uuid) to service_role;

-- The return type changes from int to text, so the old function must go first.
drop function if exists public.pay_for_job(uuid, uuid, numeric);
-- Returns the receipt number (was the amount), so the caller needs no second read.
create or replace function public.pay_for_job(p_job_id uuid, p_customer_id uuid, p_fee_rate numeric)
returns text
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_tech uuid;
  v_amount int;
  v_parts int;
  v_quote uuid;
  v_no text;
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
          public.next_receipt_no(now()), v_quote)
  returning receipt_no into v_no;
  return v_no;
end;
$$;

revoke execute on function public.pay_for_job(uuid, uuid, numeric) from public, anon, authenticated;
grant execute on function public.pay_for_job(uuid, uuid, numeric) to service_role;
