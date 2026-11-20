begin;

alter table public.volunteer_applications
  add column approval_acknowledged_at timestamptz;

create function public.acknowledge_volunteer_approval(p_expected_uid text)
returns void language plpgsql security definer set search_path = '' as $$
declare
  actor text := auth.jwt()->>'sub';
begin
  if actor is distinct from p_expected_uid or not public.firebase_owner(actor) then
    raise exception 'Verified Volunteer sign-in required' using errcode = '42501';
  end if;

  update public.volunteer_applications
  set approval_acknowledged_at = coalesce(approval_acknowledged_at, now())
  where uid = actor and status = 'approved';

  if not found then
    raise exception 'Volunteer approval required' using errcode = '42501';
  end if;
end;
$$;

revoke all on function public.acknowledge_volunteer_approval(text) from public, anon, authenticated;
grant execute on function public.acknowledge_volunteer_approval(text) to authenticated;
notify pgrst, 'reload schema';
commit;
