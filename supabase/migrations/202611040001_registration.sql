-- Registration only. Firebase UID is text; no Supabase Auth user is created.
create table public.citizen_profiles (
  uid text primary key check (length(uid) between 1 and 128),
  profile jsonb not null check (jsonb_typeof(profile) = 'object'),
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table public.volunteer_applications (
  uid text primary key check (length(uid) between 1 and 128),
  profile jsonb not null check (jsonb_typeof(profile) = 'object'),
  status text not null default 'pending', attempt_id uuid not null,
  document_paths jsonb not null check (jsonb_typeof(document_paths) = 'object'),
  submitted_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table public.registration_locks (
  uid text primary key, attempt_id uuid not null, expires_at timestamptz not null
);
alter table public.citizen_profiles enable row level security;
alter table public.volunteer_applications enable row level security;
alter table public.registration_locks enable row level security;
revoke all on public.citizen_profiles, public.volunteer_applications, public.registration_locks from anon, authenticated;
grant select on public.citizen_profiles, public.volunteer_applications to authenticated;
grant all on public.citizen_profiles, public.volunteer_applications, public.registration_locks to service_role;

create function public.firebase_owner(p_uid text) returns boolean language sql stable security invoker set search_path = '' as $$
  select coalesce(auth.jwt()->>'sub' = p_uid
    and auth.jwt()->>'aud' = 'rescuflow'
    and auth.jwt()->>'iss' = 'https://securetoken.google.com/rescuflow'
    and auth.jwt()->>'email_verified' = 'true', false)
$$;
revoke all on function public.firebase_owner(text) from public;
grant execute on function public.firebase_owner(text) to authenticated, service_role;
create policy citizen_owner_read on public.citizen_profiles for select to authenticated using (public.firebase_owner(uid));
create policy volunteer_owner_read on public.volunteer_applications for select to authenticated using (public.firebase_owner(uid));

-- Only server commands can acquire/finalise/release. The five-minute lease exceeds
-- the hosted free Edge Function's 150-second wall-clock limit.
create function public.registration_acquire(p_uid text, p_attempt uuid) returns uuid language plpgsql security invoker set search_path = '' as $$
declare previous public.registration_locks%rowtype;
begin
  perform pg_advisory_xact_lock(hashtextextended(p_uid, 0));
  select * into previous from public.registration_locks where uid = p_uid for update;
  if previous.expires_at > now() then raise exception 'Submission is processing' using errcode = '55P03'; end if;
  insert into public.registration_locks(uid, attempt_id, expires_at) values(p_uid, p_attempt, now() + interval '5 minutes')
    on conflict(uid) do update set attempt_id = excluded.attempt_id, expires_at = excluded.expires_at;
  return previous.attempt_id;
end $$;
create function public.registration_finish(p_uid text, p_attempt uuid, p_profile jsonb, p_paths jsonb) returns void language plpgsql security invoker set search_path = '' as $$
declare existing public.volunteer_applications%rowtype;
begin
  perform pg_advisory_xact_lock(hashtextextended(p_uid, 0));
  if not exists(select 1 from public.registration_locks where uid=p_uid and attempt_id=p_attempt and expires_at>now()) then
    raise exception 'Submission lease expired' using errcode = '55P03';
  end if;
  select * into existing from public.volunteer_applications where uid=p_uid;
  if existing.uid is not null then
    if existing.attempt_id = p_attempt then return; end if;
    raise exception 'Application already exists' using errcode = '23505';
  end if;
  insert into public.volunteer_applications(uid, profile, status, attempt_id, document_paths)
    values(p_uid, p_profile, 'pending', p_attempt, p_paths);
end $$;
create function public.registration_release(p_uid text, p_attempt uuid) returns void language sql security invoker set search_path = '' as $$
  delete from public.registration_locks where uid=p_uid and attempt_id=p_attempt
$$;
revoke all on function public.registration_acquire(text,uuid), public.registration_finish(text,uuid,jsonb,jsonb), public.registration_release(text,uuid) from public, anon, authenticated;
grant execute on function public.registration_acquire(text,uuid), public.registration_finish(text,uuid,jsonb,jsonb), public.registration_release(text,uuid) to service_role;

insert into storage.buckets(id, name, public, file_size_limit, allowed_mime_types) values
 ('registration-staging', 'registration-staging', false, 5242880, array['application/pdf','image/jpeg','image/png']),
 ('registration-submitted', 'registration-submitted', false, 5242880, array['application/pdf','image/jpeg','image/png']);
create policy registration_stage_insert on storage.objects for insert to authenticated with check (
  bucket_id = 'registration-staging' and public.firebase_owner((storage.foldername(name))[1])
  and array_length(string_to_array(name,'/'),1) = 3
  and (storage.foldername(name))[2] ~* '^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$'
  and storage.filename(name) in ('identity','certificate')
  and not exists(select 1 from public.volunteer_applications where uid=auth.jwt()->>'sub')
);
create policy registration_stage_read on storage.objects for select to authenticated using (
  bucket_id='registration-staging' and public.firebase_owner((storage.foldername(name))[1])
);
create policy registration_stage_delete on storage.objects for delete to authenticated using (
  bucket_id='registration-staging' and public.firebase_owner((storage.foldername(name))[1])
);
create policy registration_submitted_read on storage.objects for select to authenticated using (
  bucket_id='registration-submitted' and public.firebase_owner((storage.foldername(name))[1])
  and exists(select 1 from public.volunteer_applications where uid=auth.jwt()->>'sub'
    and (document_paths->>'identity'=name or document_paths->>'certificate'=name))
);
-- No client update/insert/delete policy for submitted files. No approval command.
