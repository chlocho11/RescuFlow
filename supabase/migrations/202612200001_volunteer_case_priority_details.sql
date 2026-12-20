-- Selected approved-case details require eligible Volunteer access.
-- Map summaries retain approximate unowned locations and exclude contacts/messages.
begin;
CREATE OR REPLACE FUNCTION public.volunteer_sos_missions(p_reference uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  actor text := auth.jwt()->>'sub';
  missions jsonb;
begin
  if not public.firebase_owner(actor) or not exists (
    select 1 from public.volunteer_applications where firebase_uid = actor and application_status = 'approved'
  ) then
    raise exception 'An approved Volunteer application is required.' using errcode = '42501';
  end if;

  select coalesce(jsonb_agg(mission order by received_at desc, sos_id), '[]'::jsonb) into missions
    from (
      select r.sos_id, r.received_at, jsonb_build_object(
        'reference', r.sos_id, 'receivedAt', r.received_at, 'status', r.sos_status,
        'emergency', r.original_report_data->>'emergency', 'people', r.original_report_data->'people',
        'priority',coalesce(d.confirmed_priority,'unassessed')
      ) || case when p_reference is not null or a.volunteer_firebase_uid = actor then jsonb_build_object(
        'location', r.original_report_data->'location', 'description', r.original_report_data->>'description',
        'waterLevel', r.original_report_data->>'waterLevel', 'reportedUrgency', r.original_report_data->>'reportedUrgency',
        'extraHelp', r.original_report_data->'extraHelp'
      ) else '{}'::jsonb end as mission
      from public.citizen_sos_requests r
      left join public.sos_mission_assignments a on a.sos_id = r.sos_id
      left join public.sos_review_decisions d on d.sos_id = r.sos_id
      where (p_reference is null or r.sos_id = p_reference)
        and (r.sos_status = 'approved' or (
          a.volunteer_firebase_uid = actor and r.sos_status in ('assigned', 'en_route', 'assistance_in_progress', 'completed')
        ))
      order by r.received_at desc, r.sos_id limit 100
    ) permitted;
  return missions;
end;
$function$;

CREATE OR REPLACE FUNCTION public.volunteer_case_map(p_limit integer DEFAULT 200, p_offset integer DEFAULT 0)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  actor text := auth.jwt()->>'sub';
  result jsonb;
begin
  if not public.firebase_owner(actor) then
    raise exception 'An approved Volunteer application is required.' using errcode = '42501';
  end if;
  -- Hold eligibility until this command finishes, including concurrent revocation.
  perform 1 from public.volunteer_applications where firebase_uid=actor and application_status='approved' for share;
  if not found then
    raise exception 'An approved Volunteer application is required.' using errcode = '42501';
  end if;
  if p_limit is null or p_limit not between 1 and 200
    or p_offset is null or p_offset not between 0 and 100000 then
    raise exception 'Invalid map pagination.' using errcode = '22023';
  end if;
  with permitted as materialized (
    select r.sos_id as reference, r.received_at, r.sos_status as status,
      coalesce(d.confirmed_priority,'unassessed') as priority,
      r.original_report_data->>'emergency' as emergency, r.original_report_data->'people' as people,
      coalesce(a.volunteer_firebase_uid=actor and r.sos_status in ('assigned','en_route','assistance_in_progress'),false) as own,
      r.original_report_data#>'{location,point}' as point
    from public.citizen_sos_requests r
    left join public.sos_mission_assignments a on a.sos_id=r.sos_id
    left join public.sos_review_decisions d on d.sos_id=r.sos_id
    where r.sos_status in ('approved','assigned','en_route','assistance_in_progress')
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
      'emergency',emergency,'people',people,'priority',priority,'isOwnAssignment',own,'approximate',not own,
      'position',case when lat between -90 and 90 and lng between -180 and 180
        then jsonb_build_object('lat',case when own then lat else round(lat,2) end,
          'lng',case when own then lng else round(lng,2) end) else null end
    ) order by own desc,received_at desc,reference) from coordinates
  ),'[]'::jsonb),'total',(select count(*) from permitted),'limit',p_limit,'offset',p_offset) into result;
  return result;
end;
$function$;
commit;
