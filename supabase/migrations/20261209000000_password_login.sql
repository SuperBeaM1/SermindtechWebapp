-- Log in with phone + password. Sign-up proves an email by a code sent to it; a forgotten
-- password is reset by a code sent to that verified email.
-- password_hash holds "scrypt$<salt>$<hash>" (base64), never the password itself.
-- Same model as earlier migrations: RLS on with no policies, server-only access via service_role.

alter table public.app_users add column if not exists password_hash text;
alter table public.app_users add column if not exists failed_logins integer not null default 0;
alter table public.app_users add column if not exists locked_until timestamptz;

alter table public.app_users drop constraint if exists app_users_failed_logins_check;
alter table public.app_users add constraint app_users_failed_logins_check check (failed_logins >= 0);

-- otp_codes keys: "reg:<email>" (sign-up), "reset:<user id>" (forgot password), "verify:<user id>" (new email).
alter table public.otp_codes drop constraint if exists otp_codes_purpose_check;
alter table public.otp_codes add constraint otp_codes_purpose_check
  check (purpose in ('register', 'login', 'verify_email', 'reset_password'));
