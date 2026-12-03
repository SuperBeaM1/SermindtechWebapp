-- Technician edits their profile and certificate list in one transaction.
-- A certificate file is kept only if it is still unclaimed (new upload) or already owned by this user.

create or replace function public.update_technician_profile(p_user_id uuid, p_technician jsonb)
returns void
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_cert jsonb;
  v_upload uuid;
begin
  update public.technician_profiles set
    birth_date = (p_technician ->> 'birthDate')::date,
    education_level = p_technician ->> 'educationLevel',
    education_status = p_technician ->> 'educationStatus',
    institution = p_technician ->> 'institution',
    major = p_technician ->> 'major',
    skills = array(select jsonb_array_elements_text(p_technician -> 'skills')),
    experience_years = (p_technician ->> 'experienceYears')::int,
    service_area = p_technician ->> 'serviceArea',
    bio = coalesce(p_technician ->> 'bio', '')
  where user_id = p_user_id;

  if not found then
    raise exception 'technician profile not found' using errcode = 'P0002';
  end if;

  delete from public.certificates where user_id = p_user_id;

  for v_cert in select * from jsonb_array_elements(coalesce(p_technician -> 'certificates', '[]'::jsonb))
  loop
    v_upload := nullif(v_cert ->> 'fileId', '')::uuid;
    if v_upload is not null then
      update public.uploads set owner_id = p_user_id
      where id = v_upload and (owner_id is null or owner_id = p_user_id);
      if not found then v_upload := null; end if;
    end if;
    insert into public.certificates (user_id, name, issuer, year, upload_id)
    values (p_user_id, v_cert ->> 'name', nullif(v_cert ->> 'issuer', ''), nullif(v_cert ->> 'year', ''), v_upload);
  end loop;
end;
$$;

revoke execute on function public.update_technician_profile(uuid, jsonb) from public, anon, authenticated;
grant execute on function public.update_technician_profile(uuid, jsonb) to service_role;
