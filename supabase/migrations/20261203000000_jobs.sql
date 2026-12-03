-- Job creation (customer) and offers (technician).
-- Same model as the init migration: RLS on with no policies, server-only access via service_role.

create table public.jobs (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references public.app_users (id) on delete cascade,
  mode text not null check (mode in ('express', 'project')),
  category text not null,
  title text not null check (char_length(title) between 3 and 100),
  description text not null check (char_length(description) between 10 and 2000),
  -- Public area shown to every technician; exact address and GPS only to the assigned one.
  area text not null check (char_length(area) between 2 and 120),
  address_detail text not null default '' check (char_length(address_detail) <= 300),
  lat double precision check (lat between -90 and 90),
  lng double precision check (lng between -180 and 180),
  budget_min int not null check (budget_min >= 0),
  budget_max int not null check (budget_max >= budget_min and budget_max <= 10000000),
  needed_by date,
  status text not null default 'open' check (status in ('open', 'assigned', 'completed', 'cancelled')),
  assigned_technician_id uuid references public.app_users (id) on delete set null,
  created_at timestamptz not null default now()
);
create index jobs_customer_id_idx on public.jobs (customer_id, created_at desc);
create index jobs_open_idx on public.jobs (category, created_at desc) where status = 'open';
create index jobs_assigned_technician_id_idx on public.jobs (assigned_technician_id);

create table public.job_photos (
  id uuid primary key default gen_random_uuid(),
  job_id uuid not null references public.jobs (id) on delete cascade,
  storage_path text not null,
  created_at timestamptz not null default now()
);
create index job_photos_job_id_idx on public.job_photos (job_id);

create table public.job_offers (
  id uuid primary key default gen_random_uuid(),
  job_id uuid not null references public.jobs (id) on delete cascade,
  technician_id uuid not null references public.app_users (id) on delete cascade,
  price int not null check (price > 0 and price <= 10000000),
  message text not null default '' check (char_length(message) <= 500),
  status text not null default 'pending' check (status in ('pending', 'accepted', 'rejected')),
  created_at timestamptz not null default now(),
  unique (job_id, technician_id)
);
create index job_offers_technician_id_idx on public.job_offers (technician_id, created_at desc);

alter table public.jobs enable row level security;
alter table public.job_photos enable row level security;
alter table public.job_offers enable row level security;

grant select, insert, update, delete on public.jobs, public.job_photos, public.job_offers to service_role;

-- Customer accepts one offer: job becomes assigned, the other offers are rejected. Atomic.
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
    and j.customer_id = p_customer_id and j.status = 'open'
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

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('job-photos', 'job-photos', false, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;
