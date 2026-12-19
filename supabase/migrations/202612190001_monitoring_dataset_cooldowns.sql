begin;
-- Each reviewer has an independent 60-second source budget per dataset.
create table public.monitoring_dataset_capture_claims (
 reviewer_firebase_uid text not null,
 kind text not null check (kind in ('water','rainfall','pps')),
 claimed_at timestamptz not null,
 primary key (reviewer_firebase_uid,kind)
);
alter table public.monitoring_dataset_capture_claims enable row level security;
revoke all on public.monitoring_dataset_capture_claims from public,anon,authenticated;
create function public.claim_monitoring_capture(p_uid text,p_kind text) returns boolean
language plpgsql security definer set search_path='' as $$
begin
 if p_uid is null or not exists(select 1 from public.sos_reviewers where firebase_uid=p_uid) then
  raise exception 'SOS reviewer access required.' using errcode='42501';
 end if;
 if p_kind is null or p_kind not in ('water','rainfall','pps') then
  raise exception 'Invalid monitoring dataset.' using errcode='22023';
 end if;
 insert into public.monitoring_dataset_capture_claims(reviewer_firebase_uid,kind,claimed_at)
 values(p_uid,p_kind,clock_timestamp())
 on conflict(reviewer_firebase_uid,kind) do update set claimed_at=excluded.claimed_at
 where public.monitoring_dataset_capture_claims.claimed_at<=clock_timestamp()-interval '60 seconds';
 if not found then raise exception 'Wait 60 seconds before refreshing this dataset.' using errcode='PT429'; end if;
 return true;
end $$;
revoke all on function public.claim_monitoring_capture(text,text) from public,anon,authenticated;
grant execute on function public.claim_monitoring_capture(text,text) to service_role;
notify pgrst, 'reload schema';
commit;
