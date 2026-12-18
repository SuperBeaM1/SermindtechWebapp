-- Standard price list, parts on quotes, and a kept history of every quote version.
-- The platform fee is charged on service + travel only, never on parts. Safe to run more than once.

-- Standard prices the admin maintains. A job copies the price when it is created.
create table if not exists public.service_catalog (
  id uuid primary key default gen_random_uuid(),
  category text not null,
  name text not null check (char_length(name) between 2 and 80),
  price int not null check (price between 100 and 100000),
  active boolean not null default true,
  sort int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (category, name)
);
alter table public.service_catalog enable row level security;
grant select, insert, update, delete on public.service_catalog to service_role;

alter table public.jobs add column if not exists catalog_service_id uuid references public.service_catalog (id) on delete set null;
alter table public.jobs add column if not exists catalog_name text;
alter table public.jobs add column if not exists catalog_price int check (catalog_price is null or catalog_price > 0);

alter table public.job_offers add column if not exists parts jsonb not null default '[]'::jsonb;
alter table public.job_offers add column if not exists parts_total int not null default 0 check (parts_total >= 0);
alter table public.job_offers add column if not exists quote_id uuid;

create sequence if not exists public.quote_no_seq;

-- Every quote version. Rows are never deleted; only status and reject_reason change.
create table if not exists public.job_quotes (
  id uuid primary key default gen_random_uuid(),
  job_id uuid not null references public.jobs (id) on delete cascade,
  version int not null check (version >= 1),
  quote_no text not null unique,
  technician_id uuid references public.app_users (id) on delete set null,
  source text not null check (source in ('catalog', 'manual')),
  catalog_service_id uuid references public.service_catalog (id) on delete set null,
  service_price int not null check (service_price > 0),
  travel_km numeric,
  travel_fee int not null default 0 check (travel_fee >= 0),
  parts jsonb not null default '[]'::jsonb,
  parts_total int not null default 0 check (parts_total >= 0),
  total int not null check (total > 0),
  fee int not null check (fee >= 0),
  status text not null default 'pending' check (status in ('pending', 'accepted', 'rejected', 'superseded', 'withdrawn')),
  reject_reason text,
  created_by uuid references public.app_users (id) on delete set null,
  created_at timestamptz not null default now(),
  unique (job_id, version)
);
create index if not exists job_quotes_job_id_idx on public.job_quotes (job_id, version desc);
alter table public.job_quotes enable row level security;
grant select, insert, update, delete on public.job_quotes to service_role;
grant usage, select on sequence public.quote_no_seq to service_role;

-- New signature: drop the old one so callers cannot reach it.
drop function if exists public.admin_quote(uuid, uuid, int, numeric, int, uuid);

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
  v_no := 'QT-' || extract(year from now())::int || '-' || lpad(nextval('public.quote_no_seq')::text, 6, '0');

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

-- Same as before, plus the quote version is marked accepted.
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
  where o.id = p_offer_id and o.status = 'pending';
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

-- Same as before, plus the pending quote version keeps the customer's reason.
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

  update public.job_quotes set status = 'rejected', reject_reason = p_reason
  where job_id = p_job_id and status = 'pending';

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

-- The fee is on service + travel only: price minus parts.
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
  select price, parts_total into v_amount, v_parts from public.job_offers
  where job_id = p_job_id and technician_id = v_tech and status = 'accepted';
  if v_amount is null then
    return null;
  end if;
  insert into public.payments (job_id, customer_id, technician_id, amount, fee)
  values (p_job_id, p_customer_id, v_tech, v_amount, round((v_amount - v_parts) * p_fee_rate)::int);
  return v_amount;
end;
$$;

revoke execute on function public.pay_for_job(uuid, uuid, numeric) from public, anon, authenticated;
grant execute on function public.pay_for_job(uuid, uuid, numeric) to service_role;

-- A declined or cancelled job withdraws its pending quote, whichever code path changed the status.
create or replace function public.job_quotes_withdraw()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  update public.job_quotes set status = 'withdrawn' where job_id = new.id and status = 'pending';
  return new;
end;
$$;

drop trigger if exists job_quotes_withdraw on public.jobs;
create trigger job_quotes_withdraw
  after update of status on public.jobs
  for each row
  when (new.status in ('declined', 'cancelled') and old.status is distinct from new.status)
  execute function public.job_quotes_withdraw();
