begin;

create or replace function public.volunteer_sos_missions(p_reference uuid)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare
  actor text := auth.jwt()->>'sub';
  missions jsonb;
begin
  if not public.firebase_owner(actor) or not exists (
    select 1 from public.volunteer_applications where uid = actor and status = 'approved'
  ) then
    raise exception 'An approved Volunteer application is required.' using errcode = '42501';
  end if;

  select coalesce(jsonb_agg(mission order by received_at desc, reference), '[]'::jsonb) into missions
    from (
      select r.reference, r.received_at, jsonb_build_object(
        'reference', r.reference, 'receivedAt', r.received_at, 'status', r.status,
        'emergency', r.original->>'emergency', 'people', r.original->'people'
      ) || case when p_reference is not null or a.volunteer_uid = actor then jsonb_build_object(
        'location', r.original->'location', 'description', r.original->>'description',
        'waterLevel', r.original->>'waterLevel', 'reportedUrgency', r.original->>'reportedUrgency',
        'extraHelp', r.original->'extraHelp'
      ) else '{}'::jsonb end as mission
      from public.citizen_sos_requests r
      left join public.sos_mission_assignments a on a.reference = r.reference
      where (p_reference is null or r.reference = p_reference)
        and (r.status = 'approved' or (
          a.volunteer_uid = actor and r.status in ('assigned', 'en_route', 'assistance_in_progress', 'completed')
        ))
      order by r.received_at desc, r.reference limit 100
    ) permitted;
  return missions;
end;
$$;

revoke all on function public.volunteer_sos_missions(uuid) from public, anon, authenticated;
grant execute on function public.volunteer_sos_missions(uuid) to authenticated;
notify pgrst, 'reload schema';
commit;
