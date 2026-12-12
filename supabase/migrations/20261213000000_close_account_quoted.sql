-- close_account also handles admin-dispatch jobs. Safe to run more than once.
-- Customer closing: their open and quoted requests are cancelled and the quotes on them withdrawn.
-- Technician closing: a quoted job that only had this technician's quote goes back to the admins.
create or replace function public.close_account(p_user_id uuid)
returns text
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_earned bigint;
  v_out bigint;
begin
  perform 1 from public.app_users where id = p_user_id and closed_at is null for update;
  if not found then
    return 'not_found';
  end if;
  -- Same lock as request_withdrawal, so a withdrawal cannot slip in between the checks.
  perform 1 from public.technician_profiles where user_id = p_user_id for update;

  if exists (
    select 1 from public.jobs
    where status = 'assigned' and (customer_id = p_user_id or assigned_technician_id = p_user_id)
  ) then
    return 'active_jobs';
  end if;

  select coalesce(sum(amount - fee), 0) into v_earned
  from public.payments where technician_id = p_user_id and status in ('held', 'released');
  select coalesce(sum(amount), 0) into v_out
  from public.withdrawals where technician_id = p_user_id and status = 'paid';
  if v_earned - v_out > 0 then
    return 'balance';
  end if;

  update public.job_offers set status = 'rejected'
  where status = 'pending'
    and job_id in (select id from public.jobs where customer_id = p_user_id and status in ('open', 'quoted'));
  update public.jobs set status = 'cancelled' where customer_id = p_user_id and status in ('open', 'quoted');

  update public.jobs j set status = 'open', quote_reject_reason = 'ช่างที่แอดมินเลือกปิดบัญชีแล้ว กรุณาจัดช่างใหม่'
  where j.status = 'quoted'
    and exists (select 1 from public.job_offers o where o.job_id = j.id and o.technician_id = p_user_id and o.status = 'pending')
    and not exists (select 1 from public.job_offers o where o.job_id = j.id and o.technician_id <> p_user_id and o.status = 'pending');
  delete from public.job_offers where technician_id = p_user_id and status = 'pending';

  update public.app_users set closed_at = now() where id = p_user_id;
  return 'ok';
end;
$$;

revoke execute on function public.close_account(uuid) from public, anon, authenticated;
grant execute on function public.close_account(uuid) to service_role;
