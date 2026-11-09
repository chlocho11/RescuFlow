begin;

create table public.sos_reviewers (uid text primary key check (btrim(uid) <> ''));
alter table public.sos_reviewers enable row level security;
revoke all on public.sos_reviewers from public, anon, authenticated;

alter table public.citizen_sos_requests
  add column status text not null default 'under_review' check (status in ('under_review', 'approved', 'rejected')),
  add column reviewed_at timestamptz,
  add column review_note text;

create table public.sos_review_decisions (
  reference uuid primary key references public.citizen_sos_requests on delete cascade,
  reviewer_uid text not null,
  status text not null check (status in ('approved', 'rejected')),
  reviewed_at timestamptz not null
);
alter table public.sos_review_decisions enable row level security;
revoke all on public.sos_review_decisions from public, anon, authenticated;

create function public.can_review_citizen_sos() returns boolean
language sql stable security definer set search_path = '' as $$
  select public.firebase_owner(auth.jwt()->>'sub')
    and exists (select 1 from public.sos_reviewers where uid = auth.jwt()->>'sub');
$$;
revoke all on function public.can_review_citizen_sos() from public, anon, authenticated;
grant execute on function public.can_review_citizen_sos() to authenticated;

create policy citizen_sos_reviewer_read on public.citizen_sos_requests
  for select to authenticated using ((select public.can_review_citizen_sos()));
create policy citizen_sos_photo_reviewer_read on public.citizen_sos_photos
  for select to authenticated using ((select public.can_review_citizen_sos()));

create function public.review_citizen_sos(p_reference uuid, p_decision text, p_note text)
returns void language plpgsql security definer set search_path = '' as $$
declare
  decision_time timestamptz := clock_timestamp();
  note text := btrim(coalesce(p_note, ''));
begin
  if not public.can_review_citizen_sos() then
    raise exception 'SOS reviewer access required.' using errcode = '42501';
  end if;
  if p_reference is null or p_decision is null or p_decision not in ('approved', 'rejected')
    or length(note) > 1000 or (p_decision = 'rejected' and note = '') then
    raise exception 'Choose a decision and include a reason for rejection.' using errcode = '22023';
  end if;
  update public.citizen_sos_requests
    set status = p_decision, reviewed_at = decision_time, review_note = nullif(note, '')
    where reference = p_reference and status = 'under_review';
  if not found then
    raise exception 'Request already reviewed or unavailable. Refresh the queue.' using errcode = '40001';
  end if;
  insert into public.sos_review_decisions(reference, reviewer_uid, status, reviewed_at)
    values (p_reference, auth.jwt()->>'sub', p_decision, decision_time);
end;
$$;
revoke all on function public.review_citizen_sos(uuid, text, text) from public, anon, authenticated;
grant execute on function public.review_citizen_sos(uuid, text, text) to authenticated;
notify pgrst, 'reload schema';
commit;
