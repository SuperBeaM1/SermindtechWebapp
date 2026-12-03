-- This project does not auto-grant table privileges to API roles.
-- Only the server (service_role / secret key) may touch these tables; anon and authenticated get nothing.
grant usage on schema public to service_role;
grant select, insert, update, delete on
  public.app_users,
  public.technician_profiles,
  public.uploads,
  public.certificates,
  public.otp_codes
to service_role;
