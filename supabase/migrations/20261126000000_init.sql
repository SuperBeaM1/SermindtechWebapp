-- SermindTech: initial schema.
-- Auth is handled by the app (phone + OTP, signed session cookie), so every table is
-- accessed server-side with the secret key only. RLS is enabled with NO policies:
-- the publishable/anon key can read or write nothing.

create table public.app_users (
  id uuid primary key default gen_random_uuid(),
  phone text not null unique check (phone ~ '^0[689][0-9]{8}$'),
  first_name text not null check (char_length(first_name) between 1 and 60),
  last_name text not null check (char_length(last_name) between 1 and 60),
  role text not null check (role in ('customer', 'technician')),
  created_at timestamptz not null default now()
);

create table public.technician_profiles (
  user_id uuid primary key references public.app_users (id) on delete cascade,
  birth_date date not null,
  education_level text not null,
  education_status text not null,
  institution text not null check (char_length(institution) <= 120),
  major text not null check (char_length(major) <= 120),
  skills text[] not null check (cardinality(skills) > 0),
  experience_years int not null check (experience_years between 0 and 60),
  service_area text not null check (char_length(service_area) <= 120),
  bio text not null default '' check (char_length(bio) <= 500),
  created_at timestamptz not null default now()
);

-- Files uploaded during sign-up. owner_id stays null until OTP verification claims them.
create table public.uploads (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid references public.app_users (id) on delete cascade,
  name text not null,
  content_type text not null,
  size_bytes int not null,
  storage_path text not null,
  created_at timestamptz not null default now()
);
create index uploads_owner_id_idx on public.uploads (owner_id);

create table public.certificates (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.app_users (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 120),
  issuer text check (char_length(issuer) <= 120),
  year text check (year ~ '^[0-9]{4}$'),
  upload_id uuid references public.uploads (id) on delete set null,
  created_at timestamptz not null default now()
);
create index certificates_user_id_idx on public.certificates (user_id);
create index certificates_upload_id_idx on public.certificates (upload_id);

create table public.otp_codes (
  phone text primary key,
  purpose text not null check (purpose in ('register', 'login')),
  code_hash text not null,
  expires_at timestamptz not null,
  attempts int not null default 0,
  sent_at timestamptz not null default now(),
  pending jsonb
);

alter table public.app_users enable row level security;
alter table public.technician_profiles enable row level security;
alter table public.uploads enable row level security;
alter table public.certificates enable row level security;
alter table public.otp_codes enable row level security;

-- Create a user (and technician profile + certificates) in one transaction.
create or replace function public.register_user(
  p_phone text,
  p_first_name text,
  p_last_name text,
  p_role text,
  p_technician jsonb default null
) returns uuid
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_id uuid;
  v_cert jsonb;
  v_upload uuid;
begin
  insert into public.app_users (phone, first_name, last_name, role)
  values (p_phone, p_first_name, p_last_name, p_role)
  returning id into v_id;

  if p_role = 'technician' and p_technician is not null then
    insert into public.technician_profiles (
      user_id, birth_date, education_level, education_status, institution, major,
      skills, experience_years, service_area, bio
    ) values (
      v_id,
      (p_technician ->> 'birthDate')::date,
      p_technician ->> 'educationLevel',
      p_technician ->> 'educationStatus',
      p_technician ->> 'institution',
      p_technician ->> 'major',
      array(select jsonb_array_elements_text(p_technician -> 'skills')),
      (p_technician ->> 'experienceYears')::int,
      p_technician ->> 'serviceArea',
      coalesce(p_technician ->> 'bio', '')
    );

    for v_cert in select * from jsonb_array_elements(coalesce(p_technician -> 'certificates', '[]'::jsonb))
    loop
      v_upload := nullif(v_cert ->> 'fileId', '')::uuid;
      if v_upload is not null then
        update public.uploads set owner_id = v_id where id = v_upload and owner_id is null;
        if not found then v_upload := null; end if;
      end if;
      insert into public.certificates (user_id, name, issuer, year, upload_id)
      values (v_id, v_cert ->> 'name', nullif(v_cert ->> 'issuer', ''), nullif(v_cert ->> 'year', ''), v_upload);
    end loop;
  end if;

  return v_id;
end;
$$;

revoke execute on function public.register_user(text, text, text, text, jsonb) from public, anon, authenticated;
grant execute on function public.register_user(text, text, text, text, jsonb) to service_role;

-- Private bucket for certificate files (no storage policies: server access only).
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('certificates', 'certificates', false, 5242880, array['image/jpeg', 'image/png', 'image/webp', 'application/pdf'])
on conflict (id) do nothing;
