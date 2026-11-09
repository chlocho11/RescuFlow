begin;

alter table public.citizen_sos_requests add column photos_finalized boolean not null default false;
create table public.citizen_sos_photos (
  reference uuid not null references public.citizen_sos_requests on delete cascade,
  ordinal smallint not null,
  name text not null,
  mime text not null,
  base64 text not null,
  primary key (reference, ordinal)
);
alter table public.citizen_sos_photos enable row level security;
revoke all on public.citizen_sos_photos from public, anon, authenticated;
grant select on public.citizen_sos_photos to authenticated;
create policy citizen_sos_photos_owner_read on public.citizen_sos_photos
  for select to authenticated using (
    exists (select 1 from public.citizen_sos_requests r where r.reference = citizen_sos_photos.reference and public.firebase_owner(r.uid))
  );

create function public.submit_citizen_sos(p_expected_uid text, p_submission_key uuid, p_original jsonb, p_photos jsonb)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  receipt jsonb;
  request_id uuid;
  finalized boolean;
  photo jsonb;
  content bytea;
  existing jsonb;
begin
  receipt := public.submit_citizen_sos(p_expected_uid, p_submission_key, p_original);
  request_id := (receipt->>'reference')::uuid;
  if jsonb_typeof(p_photos) is distinct from 'array' or octet_length(p_photos::text) > 2800000 then
    raise exception 'Invalid rescue photos.' using errcode = '22023';
  end if;
  if jsonb_array_length(p_photos) > 2 then
    raise exception 'Attach up to two photos.' using errcode = '22023';
  end if;

  select photos_finalized into strict finalized from public.citizen_sos_requests where reference = request_id for update;
  if finalized then
    select coalesce(jsonb_agg(jsonb_build_object('name', name, 'mime', mime, 'base64', base64) order by ordinal), '[]'::jsonb)
      into existing from public.citizen_sos_photos where reference = request_id;
    if existing is distinct from p_photos then
      raise exception 'This submission reference already belongs to a request with different photos.' using errcode = '23505';
    end if;
    return receipt;
  end if;

  for photo in select value from jsonb_array_elements(p_photos) loop
    if jsonb_typeof(photo) is distinct from 'object'
      or (photo - array['name','mime','base64']) <> '{}'::jsonb
      or jsonb_typeof(photo->'name') is distinct from 'string'
      or length(btrim(photo->>'name')) not between 1 and 200
      or coalesce(photo->>'mime','') not in ('image/jpeg','image/png')
      or jsonb_typeof(photo->'base64') is distinct from 'string'
      or length(photo->>'base64') not between 1 and 1398104 then
      raise exception 'Choose JPEG or PNG photos up to 1 MB each.' using errcode = '22023';
    end if;
    content := decode(photo->>'base64', 'base64');
    if octet_length(content) > 1048576
      or (photo->>'mime' = 'image/png' and substring(content from 1 for 8) <> decode('89504e470d0a1a0a', 'hex'))
      or (photo->>'mime' = 'image/jpeg' and substring(content from 1 for 3) <> decode('ffd8ff', 'hex')) then
      raise exception 'Choose a valid JPEG or PNG photo up to 1 MB.' using errcode = '22023';
    end if;
  end loop;

  insert into public.citizen_sos_photos(reference, ordinal, name, mime, base64)
    select request_id, position::smallint, value->>'name', value->>'mime', value->>'base64'
    from jsonb_array_elements(p_photos) with ordinality as attachments(value, position);
  update public.citizen_sos_requests set photos_finalized = true where reference = request_id;
  return receipt;
end;
$$;
revoke all on function public.submit_citizen_sos(text, uuid, jsonb, jsonb) from public, anon, authenticated;
grant execute on function public.submit_citizen_sos(text, uuid, jsonb, jsonb) to authenticated;
notify pgrst, 'reload schema';
commit;
