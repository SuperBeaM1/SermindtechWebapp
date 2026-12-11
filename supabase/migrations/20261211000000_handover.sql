-- How the item gets to the technician, plus photos taken at the handover.
--   onsite  = technician works at the customer's place (the old behaviour, default)
--   pickup  = technician collects the item (customer chose this because the technician is nearby)
--   dropoff = customer brings the item to the technician
-- The photo is taken by the technician on pickup, by the customer on dropoff.
-- Safe to run before or after deploying the code: the code only writes these columns for pickup/dropoff.

alter table public.jobs
  add column if not exists handover text not null default 'onsite'
  check (handover in ('onsite', 'pickup', 'dropoff'));

create table if not exists public.job_handover_photos (
  id uuid primary key default gen_random_uuid(),
  job_id uuid not null references public.jobs (id) on delete cascade,
  uploaded_by uuid not null references public.app_users (id) on delete cascade,
  storage_path text not null,
  note text not null default '' check (char_length(note) <= 300),
  created_at timestamptz not null default now()
);
create index if not exists job_handover_photos_job_id_idx on public.job_handover_photos (job_id, created_at);
create index if not exists job_handover_photos_uploaded_by_idx on public.job_handover_photos (uploaded_by);

alter table public.job_handover_photos enable row level security;
grant select, insert, update, delete on public.job_handover_photos to service_role;
