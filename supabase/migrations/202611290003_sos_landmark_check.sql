begin;

-- A trusted local importer supplies controlled place results for ONE saved assessment.
-- No rows are seeded. An empty successful search differs from a missing lookup.
create table public.sos_landmark_snapshots (
  assessment_id uuid primary key references public.sos_ai_assessments(id) on delete cascade,
  places jsonb not null check (jsonb_typeof(places) = 'array' and jsonb_array_length(places) <= 100
    and octet_length(places::text) <= 65536)
);
alter table public.sos_landmark_snapshots enable row level security;
revoke all on public.sos_landmark_snapshots from public, anon, authenticated;

create function public.sos_kk_landmark_result(p_reference uuid)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare
  pin jsonb;
  places jsonb;
  result jsonb;
  lat0 numeric;
  lng0 numeric;
begin
  select r.original#>'{location,point}', s.places into pin, places
  from public.citizen_sos_requests r
  join public.sos_ai_input_versions v on v.reference=r.reference
  join public.sos_ai_jobs j on j.reference=v.reference and j.input_version=v.input_version
    and j.original_hash=v.original_hash and j.state='succeeded'
  join public.sos_ai_assessments a on a.job_id=j.id
  join public.sos_landmark_snapshots s on s.assessment_id=a.id
  where r.reference=p_reference and r.original#>'{location,confirmed}'='true'::jsonb
    and exists (select 1 from jsonb_array_elements(a.result#>'{assessment,reported_facts}') f
      where f->>'field'='location_clue' and f->'evidence_ids' ? 'report:description'
        and f->>'value' ~* '\mKK\M')
    and exists (select 1 from jsonb_array_elements_text(a.result#>'{assessment,unknowns}') u(detail)
      where detail ~* '\mKK\M')
  order by a.created_at desc, a.id limit 1;
  if jsonb_typeof(pin->'lat')='number' and jsonb_typeof(pin->'lng')='number' then
    lat0 := (pin->>'lat')::numeric;
    lng0 := (pin->>'lng')::numeric;
  end if;
  if places is null or lat0 is null or lat0 not between -90 and 90 or lng0 not between -180 and 180 then
    return '{"status":"unavailable","candidates":[]}';
  end if;

  with entries as (
    select place->>'place_id' as id, trim(place->>'name') as name,
      case when jsonb_typeof(place->'lat')='number' then (place->>'lat')::numeric end as lat,
      case when jsonb_typeof(place->'lng')='number' then (place->>'lng')::numeric end as lng
    from jsonb_array_elements(places) place
    where lower(trim(place->>'brand'))='kk mart'
      and length(trim(place->>'place_id')) between 1 and 200
      and length(trim(place->>'name')) between 1 and 150 and place->>'name' !~ '[[:cntrl:]]'
  ), distances as (
    select id, name, 12742000 * asin(sqrt(least(1::double precision,
        sin(radians((lat-lat0)::double precision)/2)^2 +
        cos(radians(lat0::double precision))*cos(radians(lat::double precision))*
        sin(radians((lng-lng0)::double precision)/2)^2))) as metres
    from entries where lat between -90 and 90 and lng between -180 and 180
  ), nearby as (
    select distinct on (id) id, name, metres from distances where metres <= 500
    order by id, metres, name
  )
  select jsonb_build_object('status', case count(*) when 0 then 'none' when 1 then 'one' else 'multiple' end,
    'candidates',coalesce(jsonb_agg(jsonb_build_object('name',name,'distance_m',round(metres)::int)
      order by metres,name,id),'[]'::jsonb))
  into result from nearby;
  return result;
end;
$$;
revoke all on function public.sos_kk_landmark_result(uuid) from public,anon,authenticated;

create function public.get_sos_landmark_check(p_reference uuid)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.can_review_citizen_sos() then
    raise exception 'SOS reviewer access required.' using errcode='42501';
  end if;
  return public.sos_kk_landmark_result(p_reference);
end;
$$;
revoke all on function public.get_sos_landmark_check(uuid) from public,anon;
grant execute on function public.get_sos_landmark_check(uuid) to authenticated;

-- Keep the existing assignment, case evidence, and sent-message checks.
alter function public.get_mission_chat_questions(uuid) rename to base_mission_chat_questions;
revoke all on function public.base_mission_chat_questions(uuid) from public,anon,authenticated;
create function public.get_mission_chat_questions(p_reference uuid) returns text[]
language plpgsql security definer set search_path='' as $$
declare
  questions text[] := public.base_mission_chat_questions(p_reference);
  generic constant text := 'What shop or sign can you see near you?';
  landmark jsonb;
  prompt text;
begin
  if not generic=any(questions) then return questions; end if;
  landmark := public.sos_kk_landmark_result(p_reference);
  prompt := case landmark->>'status'
    when 'one' then format('Are you in front of %s?',landmark#>>'{candidates,0,name}')
    when 'multiple' then 'Which street or nearby sign can you see?'
    else generic end;
  if exists(select 1 from public.sos_messages where reference=p_reference
    and sender_role='volunteer' and body=prompt) then
    return array_remove(questions,generic);
  end if;
  return array_replace(questions,generic,prompt);
end;
$$;
revoke all on function public.get_mission_chat_questions(uuid) from public,anon;
grant execute on function public.get_mission_chat_questions(uuid) to authenticated;
notify pgrst,'reload schema';
commit;
