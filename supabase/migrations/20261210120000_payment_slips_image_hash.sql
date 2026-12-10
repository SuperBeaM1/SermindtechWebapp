-- Same slip image cannot be used twice: SHA-256 of the uploaded file, unique among slips that are not rejected.
-- Catches re-uploads of the identical file only; a re-saved or screenshotted slip still needs the admin's bank-statement check.
alter table public.payment_slips add column if not exists image_hash text;

create unique index if not exists payment_slips_image_hash_uniq
  on public.payment_slips (image_hash)
  where image_hash is not null and status <> 'rejected';
