-- Admin-dispatched service center: the customer sends symptoms, an admin talks to them,
-- sets the price and assigns a technician. The admin's quote is a job_offers row, so
-- accept_offer and the payment flow stay the same. Safe to run more than once.

-- Jobs: contact preference, decline / quote-reject reasons, two new statuses.
alter table public.jobs add column if not exists contact_pref text check (contact_pref in ('chat', 'call'));
alter table public.jobs add column if not exists call_time text check (char_length(call_time) <= 60);
alter table public.jobs add column if not exists decline_reason text check (char_length(decline_reason) <= 500);
alter table public.jobs add column if not exists quote_reject_reason text check (char_length(quote_reject_reason) <= 500);

do $$
declare c record;
begin
  for c in
    select conname from pg_constraint
    where conrelid = 'public.jobs'::regclass and contype = 'c'
      and pg_get_constraintdef(oid) like '%status%' and pg_get_constraintdef(oid) like '%assigned%'
  loop
    execute format('alter table public.jobs drop constraint %I', c.conname);
  end loop;
end $$;
alter table public.jobs add constraint jobs_status_check
  check (status in ('open', 'quoted', 'assigned', 'completed', 'cancelled', 'declined'));

-- Offers: the admin's price breakdown.
alter table public.job_offers add column if not exists service_price int check (service_price > 0);
alter table public.job_offers add column if not exists travel_km numeric(6, 1) check (travel_km >= 0);
alter table public.job_offers add column if not exists travel_fee int not null default 0 check (travel_fee >= 0);
alter table public.job_offers add column if not exists quoted_by uuid references public.app_users (id) on delete set null;

-- Chat: a separate customer <-> admin thread, and call-summary notes.
alter table public.job_messages add column if not exists thread text not null default 'tech' check (thread in ('tech', 'admin'));
alter table public.job_messages add column if not exists is_note boolean not null default false;
create index if not exists job_messages_thread_idx on public.job_messages (job_id, thread, created_at);

-- Technicians: base location (rounded, for travel pricing) and profile photo.
alter table public.technician_profiles add column if not exists base_lat double precision check (base_lat between -90 and 90);
alter table public.technician_profiles add column if not exists base_lng double precision check (base_lng between -180 and 180);
alter table public.technician_profiles add column if not exists photo_path text check (char_length(photo_path) <= 300);

-- The customer can accept an admin quote (job status 'quoted') as well as a bid (status 'open').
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
  select o.job_id, o.technician_id into v_job, v_tech
  from public.job_offers o
  join public.jobs j on j.id = o.job_id
  where o.id = p_offer_id and o.status = 'pending'
    and j.customer_id = p_customer_id and j.status in ('open', 'quoted')
  for update of j;

  if v_job is null then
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

-- One pending admin quote per job. Locks the job so two admins cannot both win.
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
declare
  v_job uuid;
begin
  select id into v_job from public.jobs
  where id = p_job_id and status in ('open', 'quoted')
  for update;

  if v_job is null then
    return false;
  end if;

  update public.job_offers set status = 'rejected'
  where job_id = p_job_id and status = 'pending' and technician_id <> p_technician_id;

  insert into public.job_offers (job_id, technician_id, price, message, status, service_price, travel_km, travel_fee, quoted_by)
  values (p_job_id, p_technician_id, p_service_price + p_travel_fee, '', 'pending', p_service_price, p_travel_km, p_travel_fee, p_admin_id)
  on conflict (job_id, technician_id) do update set
    price = excluded.price,
    message = '',
    status = 'pending',
    service_price = excluded.service_price,
    travel_km = excluded.travel_km,
    travel_fee = excluded.travel_fee,
    quoted_by = excluded.quoted_by;

  update public.jobs set status = 'quoted', quote_reject_reason = null where id = p_job_id;
  return true;
end;
$$;

revoke execute on function public.admin_quote(uuid, uuid, int, numeric, int, uuid) from public, anon, authenticated;
grant execute on function public.admin_quote(uuid, uuid, int, numeric, int, uuid) to service_role;
