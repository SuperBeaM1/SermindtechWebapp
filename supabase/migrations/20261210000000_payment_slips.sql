-- Real payments: slips uploaded by customers after a PromptPay/bank transfer.
-- Same model as earlier migrations: RLS on with no policies, server-only access via service_role.

create table if not exists public.payment_slips (
  id           uuid primary key default gen_random_uuid(),
  job_id       uuid not null references public.jobs (id) on delete cascade,
  customer_id  uuid not null references public.app_users (id) on delete cascade,
  amount       integer not null check (amount > 0),        -- price the customer had to pay (baht)
  trans_ref    text,                                        -- bank transaction reference from the slip
  status       text not null check (status in ('verified', 'pending_review', 'rejected')),
  storage_path text not null,                               -- slip image in the private "certificates" bucket
  note         text not null default '',                    -- why pending/rejected, or the admin's note
  paid_at      timestamptz,                                 -- transfer time read from the slip
  created_at   timestamptz not null default now(),
  decided_at   timestamptz
);

-- One slip can pay one job: a reference may appear only once among non-rejected slips.
create unique index if not exists payment_slips_trans_ref_uniq
  on public.payment_slips (trans_ref) where trans_ref is not null and status <> 'rejected';
create index if not exists payment_slips_job_idx on public.payment_slips (job_id, created_at desc);
create index if not exists payment_slips_pending_idx on public.payment_slips (created_at) where status = 'pending_review';

alter table public.payment_slips enable row level security;
grant select, insert, update, delete on public.payment_slips to service_role;
