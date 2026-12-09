-- LINE notifications. A user links their LINE account by sending a one-time code to the
-- SermindTech LINE Official Account; the webhook stores the LINE user id here.
-- Same model as earlier migrations: RLS on with no policies, server-only access via service_role.

alter table public.app_users add column if not exists line_user_id text;
alter table public.app_users add column if not exists line_linked_at timestamptz;

-- One LINE account can be linked to one SermindTech account at a time.
create unique index if not exists app_users_line_user_id_key
  on public.app_users (line_user_id) where line_user_id is not null;

-- otp_codes keys: "reg:<email>", "reset:<user id>", "verify:<user id>", "line:<code>" (LINE link, 10 min).
alter table public.otp_codes drop constraint if exists otp_codes_purpose_check;
alter table public.otp_codes add constraint otp_codes_purpose_check
  check (purpose in ('register', 'login', 'verify_email', 'reset_password', 'line_link'));
