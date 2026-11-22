begin;
-- Dedicated map projection: other cases never expose precise locations or identity.
create function public.volunteer_case_map(p_limit integer default 200, p_offset integer default 0)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  actor text := auth.jwt()->>'sub';
  result jsonb;
begin
  if not public.firebase_owner(actor) then
    raise exception 'An approved Volunteer application is required.' using errcode = '42501';
  end if;
  -- Hold eligibility until this command finishes, including concurrent revocation.
  perform 1 from public.volunteer_applications where uid=actor and status='approved' for share;
  if not found then
    raise exception 'An approved Volunteer application is required.' using errcode = '42501';
  end if;
  if p_limit is null or p_limit not between 1 and 200
    or p_offset is null or p_offset not between 0 and 100000 then
    raise exception 'Invalid map pagination.' using errcode = '22023';
  end if;
  with permitted as materialized (
    select r.reference, r.received_at, r.status,
      r.original->>'emergency' as emergency, r.original->'people' as people,
      coalesce(a.volunteer_uid=actor and r.status in ('assigned','en_route','assistance_in_progress'),false) as own,
      r.original#>'{location,point}' as point
    from public.citizen_sos_requests r
    left join public.sos_mission_assignments a on a.reference=r.reference
    where r.status in ('approved','assigned','en_route','assistance_in_progress')
  ), page as (
    select * from permitted order by own desc, received_at desc, reference limit p_limit offset p_offset
  ), coordinates as (
    select *,
      case when jsonb_typeof(point->'lat')='number' then (point->>'lat')::numeric end as lat,
      case when jsonb_typeof(point->'lng')='number' then (point->>'lng')::numeric end as lng
    from page
  )
  select jsonb_build_object('records',coalesce((
    select jsonb_agg(jsonb_build_object(
      'reference',reference,'receivedAt',received_at,'status',status,
      'emergency',emergency,'people',people,'isOwnAssignment',own,'approximate',not own,
      'position',case when lat between -90 and 90 and lng between -180 and 180
        then jsonb_build_object('lat',case when own then lat else round(lat,2) end,
          'lng',case when own then lng else round(lng,2) end) else null end
    ) order by own desc,received_at desc,reference) from coordinates
  ),'[]'::jsonb),'total',(select count(*) from permitted),'limit',p_limit,'offset',p_offset) into result;
  return result;
end;
$$;
revoke all on function public.volunteer_case_map(integer,integer) from public, anon, authenticated, service_role;
grant execute on function public.volunteer_case_map(integer,integer) to authenticated;
notify pgrst, 'reload schema';
commit;
