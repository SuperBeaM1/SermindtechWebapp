-- Customer reviews the assigned technician once the job is completed. One review per job.
-- Same model as earlier migrations: RLS on with no policies, server-only access via service_role.

create table public.job_reviews (
  job_id uuid primary key references public.jobs (id) on delete cascade,
  customer_id uuid not null references public.app_users (id) on delete cascade,
  technician_id uuid not null references public.app_users (id) on delete cascade,
  rating smallint not null check (rating between 1 and 5),
  comment text not null default '' check (char_length(comment) <= 500),
  created_at timestamptz not null default now()
);
create index job_reviews_technician_id_idx on public.job_reviews (technician_id, created_at desc);
create index job_reviews_customer_id_idx on public.job_reviews (customer_id);

alter table public.job_reviews enable row level security;

grant select, insert, update, delete on public.job_reviews to service_role;
