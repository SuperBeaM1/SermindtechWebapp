-- One round trip for the radar: open jobs, offer counts and the technician's own offer, filtered by the
-- technician's skills on the database side (the app no longer has to load the profile first).
-- Safe to run before or after deploying the code: the code falls back to the old queries when this is missing.
-- p_all = true, or a technician without skills, returns every open job.

create or replace function public.open_jobs_for_technician(p_technician_id uuid, p_all boolean default false)
returns jsonb
language sql
stable
security invoker
set search_path = ''
as $$
  with me as (
    select coalesce(
      (select tp.skills from public.technician_profiles tp where tp.user_id = p_technician_id),
      '{}'::text[]
    ) as skills
  )
  select coalesce(jsonb_agg(x.job order by x.mode, x.created_at desc), '[]'::jsonb)
  from (
    select
      to_jsonb(j) || jsonb_build_object(
        'offer_count', (select count(*) from public.job_offers o where o.job_id = j.id),
        'my_price', m.price,
        'my_status', m.status
      ) as job,
      j.mode,
      j.created_at
    from public.jobs j
    left join public.job_offers m on m.job_id = j.id and m.technician_id = p_technician_id
    where j.status = 'open'
      and (
        p_all
        or cardinality((select skills from me)) = 0
        or j.category in (select unnest(skills) from me)
      )
    order by j.mode, j.created_at desc
    limit 100
  ) x;
$$;

revoke execute on function public.open_jobs_for_technician(uuid, boolean) from public, anon, authenticated;
grant execute on function public.open_jobs_for_technician(uuid, boolean) to service_role;
