begin;

create table public.volunteer_reviewers (uid text primary key check (btrim(uid) <> ''));
create table public.volunteer_approval_audit (
  applicant_uid text primary key references public.volunteer_applications(uid) on delete cascade,
  reviewer_uid text not null,
  volunteer_id text not null unique,
  approved_at timestamptz not null
);
alter table public.volunteer_reviewers enable row level security;
alter table public.volunteer_approval_audit enable row level security;
revoke all on public.volunteer_reviewers, public.volunteer_approval_audit from public, anon, authenticated;

create function public.can_review_volunteer_applications() returns boolean
language sql stable security definer set search_path = '' as $$
  select public.firebase_owner(auth.jwt()->>'sub')
    and exists (select 1 from public.volunteer_reviewers where uid = auth.jwt()->>'sub');
$$;
revoke all on function public.can_review_volunteer_applications() from public, anon, authenticated;
grant execute on function public.can_review_volunteer_applications() to authenticated;

create policy volunteer_reviewer_read on public.volunteer_applications
  for select to authenticated using ((select public.can_review_volunteer_applications()));
create policy volunteer_reviewer_document_read on storage.objects
  for select to authenticated using (
    bucket_id = 'registration-submitted' and (select public.can_review_volunteer_applications())
    and exists (
      select 1 from public.volunteer_applications a
      where a.uid = (storage.foldername(name))[1]
        and name in (a.document_paths->>'identity', a.document_paths->>'certificate')
    )
  );

create function public.approve_volunteer_application(p_uid text) returns text
language plpgsql security definer set search_path = '' as $$
declare
  application public.volunteer_applications%rowtype;
  issued_id text;
  approved_time timestamptz;
  prefix text;
begin
  if not public.can_review_volunteer_applications() then
    raise exception 'Volunteer reviewer access required.' using errcode = '42501';
  end if;

  select * into application from public.volunteer_applications where uid = p_uid for update;
  if application.status = 'approved' then
    select volunteer_id into issued_id from public.volunteer_approval_audit where applicant_uid = p_uid;
    if issued_id is not null then return issued_id; end if;
  end if;
  if application.status is distinct from 'pending' then
    raise exception 'Only pending applications can be approved.' using errcode = 'PT409';
  end if;

  prefix := application.uid || '/' || application.attempt_id::text || '/';
  if application.document_paths->>'identity' is distinct from (prefix || 'identity')
    or application.document_paths->>'certificate' is distinct from (prefix || 'certificate')
    or (select count(*) from storage.objects where bucket_id='registration-submitted'
      and name in (prefix || 'identity', prefix || 'certificate')) <> 2 then
    raise exception 'Both submitted documents must be available before approval.' using errcode = '22023';
  end if;

  issued_id := 'V-' || gen_random_uuid()::text;
  approved_time := clock_timestamp();
  insert into public.volunteer_approval_audit(applicant_uid, reviewer_uid, volunteer_id, approved_at)
    values (p_uid, auth.jwt()->>'sub', issued_id, approved_time);
  update public.volunteer_applications set status = 'approved',
    profile = jsonb_set(application.profile, '{volunteerId}', to_jsonb(issued_id)),
    updated_at = approved_time where uid = p_uid;
  return issued_id;
end;
$$;
revoke all on function public.approve_volunteer_application(text) from public, anon, authenticated;
grant execute on function public.approve_volunteer_application(text) to authenticated;
notify pgrst, 'reload schema';
commit;
