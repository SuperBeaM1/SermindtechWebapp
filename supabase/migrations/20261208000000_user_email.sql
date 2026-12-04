-- Optional email on accounts. An email counts only once verified by a code sent to it;
-- a verified email can be used to log in (OTP by email) and for receipts / account recovery.
-- Same model as earlier migrations: RLS on with no policies, server-only access via service_role.

alter table public.app_users add column if not exists email text;
alter table public.app_users add column if not exists email_verified_at timestamptz;

alter table public.app_users drop constraint if exists app_users_email_format;
alter table public.app_users add constraint app_users_email_format
  check (email is null or (char_length(email) <= 254 and email = lower(email) and email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$'));

-- One verified owner per email. Unverified entries may repeat until someone proves ownership.
create unique index if not exists app_users_verified_email_idx
  on public.app_users (email) where email_verified_at is not null;

-- otp_codes is keyed by the "phone" column; email codes use the keys "email:<address>" (login)
-- and "verify:<user id>" (confirm a new email), so the key no longer has to be a phone number.
alter table public.otp_codes drop constraint if exists otp_codes_purpose_check;
alter table public.otp_codes add constraint otp_codes_purpose_check
  check (purpose in ('register', 'login', 'verify_email'));
