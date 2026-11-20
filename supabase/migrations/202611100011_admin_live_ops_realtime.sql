begin;

create policy "SOS reviewers receive Live Ops broadcasts"
  on realtime.messages for select to authenticated
  using (
    extension = 'broadcast'
    and (select realtime.topic()) = 'admin:live-ops'
    and (select public.can_review_citizen_sos())
  );

create function public.notify_admin_live_ops()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'UPDATE' and new.status is not distinct from old.status then
    return null;
  end if;
  -- The event is only a signal to refresh the reviewer-authorized query.
  perform realtime.send('{}'::jsonb, 'cases-changed', 'admin:live-ops', true);
  return null;
exception when others then
  -- A notification failure must never roll back an SOS or mission transition.
  raise warning 'Live Ops broadcast failed (%)', sqlstate;
  return null;
end;
$$;

revoke all on function public.notify_admin_live_ops() from public, anon, authenticated;
create trigger notify_admin_live_ops
  after insert or update of status or delete on public.citizen_sos_requests
  for each row execute function public.notify_admin_live_ops();

commit;
