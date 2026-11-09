begin;

create table public.citizen_sos_requests (
  reference uuid primary key default gen_random_uuid(),
  uid text not null,
  submission_key uuid not null,
  original jsonb not null,
  received_at timestamptz not null default clock_timestamp(),
  unique (uid, submission_key)
);
create index citizen_sos_requests_owner_time on public.citizen_sos_requests (uid, received_at desc);
alter table public.citizen_sos_requests enable row level security;
revoke all on public.citizen_sos_requests from public, anon, authenticated;
grant select on public.citizen_sos_requests to authenticated;
create policy citizen_sos_owner_read on public.citizen_sos_requests
  for select to authenticated using (public.firebase_owner(uid));

create function public.submit_citizen_sos(p_expected_uid text, p_submission_key uuid, p_original jsonb)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  owner_uid text := auth.jwt()->>'sub';
  saved public.citizen_sos_requests%rowtype;
  place jsonb := p_original->'location';
  point jsonb := place->'point';
  contact jsonb := p_original->'contact';
  people numeric;
begin
  if coalesce(owner_uid, '') = '' or owner_uid is distinct from p_expected_uid
    or not public.firebase_owner(owner_uid) then
    raise exception 'Sign in with your verified account before submitting.' using errcode = '42501';
  end if;

  if p_submission_key is null or jsonb_typeof(p_original) is distinct from 'object'
    or octet_length(p_original::text) > 16384 then
    raise exception 'Invalid rescue request.' using errcode = '22023';
  end if;
  if (p_original - array['location','emergency','waterLevel','reportedUrgency','people','extraHelp','description','contact']) <> '{}'::jsonb
    or jsonb_typeof(place) is distinct from 'object'
    or place->'confirmed' is distinct from 'true'::jsonb
    or jsonb_typeof(place->'address') is distinct from 'string'
    or length(place->>'address') > 1000
    or (place - array['point','confirmed','address','observedAt','accuracy']) <> '{}'::jsonb
    or jsonb_typeof(point) is distinct from 'object'
    or (point - array['lat','lng']) <> '{}'::jsonb
    or jsonb_typeof(point->'lat') is distinct from 'number'
    or jsonb_typeof(point->'lng') is distinct from 'number'
    or jsonb_typeof(p_original->'people') is distinct from 'number'
    or jsonb_typeof(p_original->'description') is distinct from 'string'
    or length(btrim(p_original->>'description')) not between 1 and 3000
    or coalesce(p_original->>'emergency', '') not in ('Trapped by floodwater','Medical help','Evacuation help','Other flood emergency')
    or coalesce(p_original->>'waterLevel', '') not in ('Ankle deep','Knee to waist','Above waist','Not sure')
    or coalesce(p_original->>'reportedUrgency', '') not in ('','Low','Moderate','High')
    or jsonb_typeof(p_original->'extraHelp') is distinct from 'array' then
    raise exception 'Check the rescue location and request details.' using errcode = '22023';
  end if;

  people := (p_original->>'people')::numeric;
  if abs((point->>'lat')::numeric) > 90 or abs((point->>'lng')::numeric) > 180
    or people < 1 or people > 2147483647 or people <> trunc(people)
    or jsonb_array_length(p_original->'extraHelp') > 4
    or not (p_original->'extraHelp' <@ '["Child","Older adult","Person with disability","Medical needs"]'::jsonb)
    or (contact is not null and (jsonb_typeof(contact) is distinct from 'object'
      or (contact - array['fullName','phone']) <> '{}'::jsonb
      or jsonb_typeof(contact->'fullName') is distinct from 'string'
      or jsonb_typeof(contact->'phone') is distinct from 'string'
      or length(btrim(contact->>'fullName')) not between 1 and 150
      or length(btrim(contact->>'phone')) not between 1 and 40)) then
    raise exception 'Check the coordinates, people count and contact details.' using errcode = '22023';
  end if;

  insert into public.citizen_sos_requests (uid, submission_key, original)
    values (owner_uid, p_submission_key, p_original)
    on conflict (uid, submission_key) do nothing
    returning * into saved;
  if not found then
    select * into strict saved from public.citizen_sos_requests
      where uid = owner_uid and submission_key = p_submission_key;
    if saved.original is distinct from p_original then
      raise exception 'This submission reference already belongs to a different request.' using errcode = '23505';
    end if;
  end if;
  return jsonb_build_object('reference', saved.reference, 'receivedAt', saved.received_at);
end;
$$;
revoke all on function public.submit_citizen_sos(text, uuid, jsonb) from public, anon, authenticated;
grant execute on function public.submit_citizen_sos(text, uuid, jsonb) to authenticated;
notify pgrst, 'reload schema';
commit;
