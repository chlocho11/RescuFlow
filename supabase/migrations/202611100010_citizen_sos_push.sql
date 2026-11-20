begin;

create table public.citizen_push_devices (
  id uuid primary key default gen_random_uuid(),
  uid text not null,
  endpoint text not null unique,
  p256dh text not null,
  auth_key text not null
);
create index citizen_push_devices_uid on public.citizen_push_devices(uid);

create table public.citizen_push_queue (
  id bigint generated always as identity primary key,
  device_id uuid not null references public.citizen_push_devices(id) on delete cascade,
  status text not null,
  attempts int not null default 0,
  next_attempt timestamptz not null default now(),
  expires_at timestamptz not null default now() + interval '30 minutes'
);
create index citizen_push_queue_due on public.citizen_push_queue(next_attempt);

alter table public.citizen_push_devices enable row level security;
alter table public.citizen_push_queue enable row level security;
revoke all on public.citizen_push_devices, public.citizen_push_queue from anon, authenticated, public;
grant select, delete on public.citizen_push_devices, public.citizen_push_queue to service_role;

create function public.set_citizen_push_device(
  p_uid text, p_endpoint text, p_p256dh text, p_auth text, p_enabled boolean
) returns boolean language plpgsql security definer set search_path = '' as $$
begin
  if not public.firebase_owner(p_uid) then
    raise exception 'Citizen sign-in required' using errcode = '42501';
  end if;
  if p_enabled is null or p_endpoint is null or length(p_endpoint) > 2048
    or p_endpoint !~ '^https://(fcm\.googleapis\.com|updates\.push\.services\.mozilla\.com|web\.push\.apple\.com)/[^[:space:]#]+$'
    or p_p256dh is null or p_p256dh !~ '^[A-Za-z0-9_-]{87}$'
    or p_auth is null or p_auth !~ '^[A-Za-z0-9_-]{22}$' then
    raise exception 'Invalid or unsupported push subscription' using errcode = '22023';
  end if;
  if not p_enabled then
    delete from public.citizen_push_devices
      where uid = p_uid and endpoint = p_endpoint and auth_key = p_auth and p256dh = p_p256dh;
    return false;
  end if;
  -- Replace ownership and discard old pending messages when the same browser changes accounts.
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(p_endpoint, 0));
  delete from public.citizen_push_devices
    where endpoint = p_endpoint and uid <> p_uid and auth_key = p_auth and p256dh = p_p256dh;
  insert into public.citizen_push_devices(uid, endpoint, p256dh, auth_key)
    values (p_uid, p_endpoint, p_p256dh, p_auth)
    on conflict (endpoint) do nothing;
  return exists (select 1 from public.citizen_push_devices
    where endpoint = p_endpoint and uid = p_uid and auth_key = p_auth and p256dh = p_p256dh);
end;
$$;

create function public.queue_citizen_sos_push() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.status is distinct from old.status
    and new.status in ('approved', 'assigned', 'en_route', 'assistance_in_progress', 'completed') then
    insert into public.citizen_push_queue(device_id, status)
      select id, new.status from public.citizen_push_devices where uid = new.uid;
  end if;
  return new;
end;
$$;
create trigger citizen_sos_push after update of status on public.citizen_sos_requests
for each row execute function public.queue_citizen_sos_push();

create function public.claim_citizen_push_batch()
returns table(id bigint, device_id uuid, status text)
language plpgsql security definer set search_path = '' as $$
begin
  delete from public.citizen_push_queue q where q.expires_at <= now()
    or (q.attempts >= 5 and q.next_attempt <= now());
  return query
    with due as (
      select q.id from public.citizen_push_queue q
      where q.next_attempt <= now() and q.attempts < 5
      order by q.next_attempt, q.id limit 20 for update skip locked
    )
    update public.citizen_push_queue q
      set attempts = q.attempts + 1, next_attempt = now() + interval '2 minutes'
      from due where q.id = due.id
      returning q.id, q.device_id, q.status;
end;
$$;
revoke all on function public.set_citizen_push_device(text,text,text,text,boolean) from public, anon, authenticated;
grant execute on function public.set_citizen_push_device(text,text,text,text,boolean) to authenticated;
revoke all on function public.queue_citizen_sos_push() from public, anon, authenticated;
revoke all on function public.claim_citizen_push_batch() from public, anon, authenticated;
grant execute on function public.claim_citizen_push_batch() to service_role;
notify pgrst, 'reload schema';
commit;
