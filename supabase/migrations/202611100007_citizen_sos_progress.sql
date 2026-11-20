begin;

alter table public.citizen_sos_requests
  drop constraint citizen_sos_requests_status_check,
  add constraint citizen_sos_requests_status_check check (
    status in ('under_review', 'approved', 'rejected', 'assigned', 'en_route', 'assistance_in_progress', 'completed')
  ),
  add column mission_progress jsonb not null default '{}'::jsonb;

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
      ) || case when a.volunteer_uid = actor then jsonb_build_object(
        'location', r.original->'location', 'description', r.original->>'description'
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

create function public.update_sos_mission_progress(p_reference uuid, p_status text)
returns void language plpgsql security definer set search_path = '' as $$
declare
  actor text := auth.jwt()->>'sub';
  current_status text;
  next_status text;
begin
  if not public.firebase_owner(actor) then
    raise exception 'An approved Volunteer application is required.' using errcode = '42501';
  end if;
  perform 1 from public.volunteer_applications where uid = actor and status = 'approved' for share;
  if not found then
    raise exception 'An approved Volunteer application is required.' using errcode = '42501';
  end if;
  if p_status is null or p_status not in ('en_route', 'assistance_in_progress', 'completed') then
    raise exception 'Invalid progress status.' using errcode = '22023';
  end if;
  select r.status into current_status
    from public.citizen_sos_requests r
    join public.sos_mission_assignments a on a.reference = r.reference
    where r.reference = p_reference and a.volunteer_uid = actor for update of r;
  if not found then
    raise exception 'Only the assigned Volunteer can update this mission.' using errcode = '42501';
  end if;
  if current_status = p_status then return; end if;
  next_status := case current_status
    when 'assigned' then 'en_route'
    when 'en_route' then 'assistance_in_progress'
    when 'assistance_in_progress' then 'completed'
  end;
  if p_status is distinct from next_status then
    raise exception 'This progress update is out of order. Refresh the mission.' using errcode = 'PT409';
  end if;
  update public.citizen_sos_requests
    set status = p_status, mission_progress = mission_progress || jsonb_build_object(p_status, clock_timestamp())
    where reference = p_reference;
end;
$$;
revoke all on function public.update_sos_mission_progress(uuid, text) from public, anon, authenticated;
grant execute on function public.update_sos_mission_progress(uuid, text) to authenticated;
notify pgrst, 'reload schema';
commit;
