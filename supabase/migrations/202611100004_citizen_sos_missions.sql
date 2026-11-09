begin;

alter table public.citizen_sos_requests
  drop constraint citizen_sos_requests_status_check,
  add constraint citizen_sos_requests_status_check check (status in ('under_review', 'approved', 'rejected', 'assigned')),
  add column assigned_at timestamptz;

create table public.sos_mission_assignments (
  reference uuid primary key references public.citizen_sos_requests on delete cascade,
  volunteer_uid text not null,
  assigned_at timestamptz not null
);
alter table public.sos_mission_assignments enable row level security;
revoke all on public.sos_mission_assignments from public, anon, authenticated;

create function public.volunteer_sos_missions(p_reference uuid)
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
        and (r.status = 'approved' or (r.status = 'assigned' and a.volunteer_uid = actor))
      order by r.received_at desc, r.reference limit 100
    ) permitted;
  return missions;
end;
$$;

create function public.accept_sos_mission(p_reference uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare
  actor text := auth.jwt()->>'sub';
  current_status text;
  claimed_at timestamptz;
begin
  if not public.firebase_owner(actor) then
    raise exception 'An approved Volunteer application is required.' using errcode = '42501';
  end if;
  perform 1 from public.volunteer_applications where uid = actor and status = 'approved' for share;
  if not found then
    raise exception 'An approved Volunteer application is required.' using errcode = '42501';
  end if;
  select status into current_status from public.citizen_sos_requests where reference = p_reference for update;
  if current_status = 'assigned' and exists (
    select 1 from public.sos_mission_assignments where reference = p_reference and volunteer_uid = actor
  ) then
    return;
  end if;
  if current_status is distinct from 'approved' then
    raise exception 'This mission is no longer available.' using errcode = 'PT409';
  end if;
  claimed_at := clock_timestamp();
  insert into public.sos_mission_assignments(reference, volunteer_uid, assigned_at)
    values (p_reference, actor, claimed_at);
  update public.citizen_sos_requests set status = 'assigned', assigned_at = claimed_at where reference = p_reference;
end;
$$;

revoke all on function public.volunteer_sos_missions(uuid), public.accept_sos_mission(uuid) from public, anon, authenticated;
grant execute on function public.volunteer_sos_missions(uuid), public.accept_sos_mission(uuid) to authenticated;
notify pgrst, 'reload schema';
commit;
