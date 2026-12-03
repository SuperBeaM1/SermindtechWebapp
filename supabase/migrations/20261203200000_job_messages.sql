-- Chat between the customer and the assigned technician of a job.
-- Same model as earlier migrations: RLS on with no policies, server-only access via service_role.

create table public.job_messages (
  id uuid primary key default gen_random_uuid(),
  job_id uuid not null references public.jobs (id) on delete cascade,
  sender_id uuid not null references public.app_users (id) on delete cascade,
  body text not null check (char_length(body) between 1 and 1000),
  created_at timestamptz not null default now()
);
create index job_messages_job_id_idx on public.job_messages (job_id, created_at);
create index job_messages_sender_id_idx on public.job_messages (sender_id);

alter table public.job_messages enable row level security;

grant select, insert, update, delete on public.job_messages to service_role;
