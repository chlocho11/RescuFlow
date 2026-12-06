begin;

-- Compatible extension: existing Citizen endpoints and legacy delivery queues
-- are retained. A navigation role is validated against trusted application data.
alter table public.citizen_push_devices add column app_role text not null default 'citizen'
  check (app_role in ('citizen','volunteer','admin'));

create table public.app_notification_events (
  id uuid primary key default gen_random_uuid(),
  recipient_uid text not null check (length(recipient_uid) between 1 and 128),
  event_key text not null check (length(event_key) between 1 and 500),
  kind text not null check (kind in ('chat','mission','admin_review','monitoring_water','monitoring_rainfall')),
  reference uuid references public.citizen_sos_requests(reference) on delete cascade,
  area text check (length(area) between 1 and 100),
  severity text check (severity in ('warning','danger')),
  title text not null check (length(title) between 1 and 120),
  body text not null check (length(body) between 1 and 300),
  details jsonb not null default '{}'::jsonb check (jsonb_typeof(details)='object' and octet_length(details::text)<=8000),
  created_at timestamptz not null default clock_timestamp(),
  expires_at timestamptz not null default now()+interval '30 minutes',
  read_at timestamptz,
  unique(recipient_uid,event_key)
);
create index app_notification_events_recipient_time on public.app_notification_events(recipient_uid,created_at desc,id);
create table public.app_notification_deliveries (
  id bigint generated always as identity primary key,
  notification_id uuid not null references public.app_notification_events(id) on delete cascade,
  device_id uuid not null references public.citizen_push_devices(id) on delete cascade,
  attempts integer not null default 0 check (attempts between 0 and 5),
  next_attempt timestamptz not null default now(),
  delivered_at timestamptz,
  cancelled boolean not null default false,
  unique(notification_id,device_id)
);
create index app_notification_deliveries_due on public.app_notification_deliveries(next_attempt,id)
  where delivered_at is null and not cancelled;
alter table public.app_notification_events enable row level security;
alter table public.app_notification_deliveries enable row level security;
revoke all on public.app_notification_events,public.app_notification_deliveries from public,anon,authenticated;
revoke all on sequence public.app_notification_deliveries_id_seq from public,anon,authenticated;
grant select,update,delete on public.app_notification_events,public.app_notification_deliveries to service_role;
grant usage,select on sequence public.app_notification_deliveries_id_seq to service_role;

create function public.app_push_role_allowed(p_uid text,p_role text) returns boolean
language sql stable security definer set search_path='' as $$
  select case p_role
    when 'citizen' then exists(select 1 from public.citizen_profiles where uid=p_uid)
    when 'volunteer' then exists(select 1 from public.volunteer_applications where uid=p_uid and status='approved')
    when 'admin' then exists(select 1 from public.sos_reviewers where uid=p_uid)
      or exists(select 1 from public.volunteer_reviewers where uid=p_uid)
    else false end
$$;
revoke all on function public.app_push_role_allowed(text,text) from public,anon,authenticated;

-- Migration 2 supplies the fresh station/episode/subscription check. Fail closed
-- if only the compatible notification foundation has been installed.
create function public.monitoring_app_notification_is_current(p_notification_id uuid) returns boolean
language sql stable security definer set search_path='' as $$ select false $$;
revoke all on function public.monitoring_app_notification_is_current(uuid) from public,anon,authenticated;
grant execute on function public.monitoring_app_notification_is_current(uuid) to service_role;

create function public.app_notification_recipient_allowed(p_notification_id uuid,p_uid text) returns boolean
language plpgsql stable security definer set search_path='' as $$
declare n public.app_notification_events%rowtype; r public.citizen_sos_requests%rowtype; assignee text;
begin
  select * into n from public.app_notification_events where id=p_notification_id and recipient_uid=p_uid;
  if n.id is null then return false; end if;
  if n.kind in ('monitoring_water','monitoring_rainfall') then
    return public.monitoring_app_notification_is_current(n.id);
  end if;
  select * into r from public.citizen_sos_requests where reference=n.reference;
  if r.reference is null then return false; end if;
  if n.kind='admin_review' or (n.kind='mission' and n.details->>'audience'='admin') then
    return exists(select 1 from public.sos_reviewers where uid=p_uid);
  end if;
  select volunteer_uid into assignee from public.sos_mission_assignments where reference=n.reference;
  if n.kind='chat' then
    return r.status in ('assigned','en_route','assistance_in_progress','completed') and
      (r.uid=p_uid or (assignee=p_uid and public.app_push_role_allowed(p_uid,'volunteer')));
  end if;
  if n.kind='mission' then
    return public.app_push_role_allowed(p_uid,'volunteer') and
      (r.status='approved' or assignee=p_uid);
  end if;
  return false;
end $$;
revoke all on function public.app_notification_recipient_allowed(uuid,text) from public,anon,authenticated;

-- A UID can have more than one legitimate role; do not send a Citizen chat to
-- that UID's Admin installation, or a mission offer to its Citizen installation.
create function public.app_notification_device_role_matches(p_notification_id uuid,p_role text) returns boolean
language sql stable security definer set search_path='' as $$
  select case when n.kind in ('monitoring_water','monitoring_rainfall') then p_role in ('citizen','volunteer','admin')
    when n.kind='admin_review' or n.details->>'audience'='admin' then p_role='admin'
    when n.kind='mission' then p_role='volunteer'
    when n.kind='chat' then p_role=case when r.uid=n.recipient_uid then 'citizen' else 'volunteer' end
    else false end
  from public.app_notification_events n left join public.citizen_sos_requests r on r.reference=n.reference
  where n.id=p_notification_id
$$;
revoke all on function public.app_notification_device_role_matches(uuid,text) from public,anon,authenticated;

create function public.enqueue_app_notification(
  p_recipient_uid text,p_event_key text,p_kind text,p_title text,p_body text,
  p_reference uuid default null,p_area text default null,p_severity text default null,
  p_details jsonb default '{}'::jsonb,p_expires_at timestamptz default now()+interval '30 minutes'
) returns uuid language plpgsql security definer set search_path='' as $$
declare event_id uuid;
begin
  if p_expires_at is null or p_expires_at<=now() then return null; end if;
  insert into public.app_notification_events(recipient_uid,event_key,kind,title,body,reference,area,severity,details,expires_at)
    values(p_recipient_uid,p_event_key,p_kind,p_title,p_body,p_reference,p_area,p_severity,p_details,p_expires_at)
    on conflict(recipient_uid,event_key) do nothing returning id into event_id;
  if event_id is null then
    select id into event_id from public.app_notification_events where recipient_uid=p_recipient_uid and event_key=p_event_key;
  end if;
  insert into public.app_notification_deliveries(notification_id,device_id)
    select n.id,d.id from public.app_notification_events n
    join public.citizen_push_devices d on d.uid=n.recipient_uid
    where n.id=event_id and public.app_push_role_allowed(d.uid,d.app_role)
      and public.app_notification_device_role_matches(n.id,d.app_role)
      and (n.kind not in ('monitoring_water','monitoring_rainfall') or exists(
        select 1 from public.citizen_weather_push_preferences p where p.device_id=d.id and p.area=n.area))
    on conflict(notification_id,device_id) do nothing;
  return event_id;
end $$;
revoke all on function public.enqueue_app_notification(text,text,text,text,text,uuid,text,text,jsonb,timestamptz) from public,anon,authenticated;
grant execute on function public.enqueue_app_notification(text,text,text,text,text,uuid,text,text,jsonb,timestamptz) to service_role;

create function public.set_app_push_device(p_uid text,p_endpoint text,p_p256dh text,p_auth text,p_enabled boolean,p_role text)
returns boolean language plpgsql security definer set search_path='' as $$
declare saved boolean; device uuid;
begin
  if not public.firebase_owner(p_uid) then raise exception 'Sign-in required.' using errcode='42501'; end if;
  if p_role is null or p_role not in ('citizen','volunteer','admin') then
    raise exception 'Invalid notification role.' using errcode='22023';
  end if;
  -- Disabling remains possible after operational eligibility is withdrawn.
  if p_enabled is true and not public.app_push_role_allowed(p_uid,p_role) then
    raise exception 'Notification access is unavailable for this role.' using errcode='42501';
  end if;
  saved:=public.set_citizen_push_device(p_uid,p_endpoint,p_p256dh,p_auth,p_enabled);
  if saved then
    update public.citizen_push_devices set app_role=p_role
      where uid=p_uid and endpoint=p_endpoint and p256dh=p_p256dh and auth_key=p_auth returning id into device;
    if p_role<>'citizen' then
      delete from public.citizen_push_queue where device_id=device;
    end if;
    -- A newly enabled device can receive still-valid unread events, never private
    -- history merely because its endpoint existed for a previous account.
    insert into public.app_notification_deliveries(notification_id,device_id)
      select n.id,device from public.app_notification_events n where n.recipient_uid=p_uid
        and n.read_at is null and n.expires_at>now() and public.app_notification_recipient_allowed(n.id,p_uid)
        and public.app_notification_device_role_matches(n.id,p_role)
        and (n.kind not in ('monitoring_water','monitoring_rainfall') or exists(
          select 1 from public.citizen_weather_push_preferences p where p.device_id=device and p.area=n.area))
      on conflict(notification_id,device_id) do nothing;
  end if;
  return saved;
end $$;
revoke all on function public.set_app_push_device(text,text,text,text,boolean,text) from public,anon,authenticated;
grant execute on function public.set_app_push_device(text,text,text,text,boolean,text) to authenticated;

create function public.list_app_notifications(p_uid text,p_limit integer default 100) returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare result jsonb;
begin
  if not public.firebase_owner(p_uid) then raise exception 'Sign-in required.' using errcode='42501'; end if;
  if p_limit is null or p_limit<1 or p_limit>100 then raise exception 'Invalid notification limit.' using errcode='22023'; end if;
  select coalesce(jsonb_agg(item order by created_at desc,id),'[]'::jsonb) into result from (
    select n.id,n.created_at,jsonb_build_object('id',n.id,'kind',n.kind,'reference',n.reference,'area',n.area,
      'severity',n.severity,'title',n.title,'body',n.body,'details',n.details,'at',n.created_at,
      'expiresAt',n.expires_at,'read',n.read_at is not null) item
    from public.app_notification_events n where n.recipient_uid=p_uid
      and (n.kind in ('monitoring_water','monitoring_rainfall') or n.created_at>now()-interval '7 days')
      and public.app_notification_recipient_allowed(n.id,p_uid)
    order by n.created_at desc,n.id limit p_limit
  ) visible;
  return result;
end $$;
create function public.mark_app_notifications_read(p_uid text,p_ids uuid[]) returns integer
language plpgsql security definer set search_path='' as $$
declare changed integer;
begin
  if not public.firebase_owner(p_uid) then raise exception 'Sign-in required.' using errcode='42501'; end if;
  if p_ids is null or cardinality(p_ids)>100 then raise exception 'Invalid notification selection.' using errcode='22023'; end if;
  update public.app_notification_events n set read_at=coalesce(n.read_at,now())
    where n.recipient_uid=p_uid and n.id=any(p_ids) and n.read_at is null
      and public.app_notification_recipient_allowed(n.id,p_uid);
  get diagnostics changed=row_count;
  return changed;
end $$;
revoke all on function public.list_app_notifications(text,integer),public.mark_app_notifications_read(text,uuid[]) from public,anon,authenticated;
grant execute on function public.list_app_notifications(text,integer),public.mark_app_notifications_read(text,uuid[]) to authenticated;

create function public.app_notification_push_is_current(p_id bigint) returns boolean
language plpgsql stable security definer set search_path='' as $$
declare n public.app_notification_events%rowtype; d public.citizen_push_devices%rowtype; actual_status text;
begin
  select e.* into n from public.app_notification_deliveries q join public.app_notification_events e on e.id=q.notification_id
    where q.id=p_id and q.delivered_at is null and not q.cancelled;
  select p.* into d from public.app_notification_deliveries q join public.citizen_push_devices p on p.id=q.device_id where q.id=p_id;
  if n.id is null or d.id is null or n.expires_at<=now() or n.recipient_uid<>d.uid
    or not public.app_push_role_allowed(d.uid,d.app_role) or not public.app_notification_recipient_allowed(n.id,d.uid)
    or not coalesce(public.app_notification_device_role_matches(n.id,d.app_role),false) then return false; end if;
  if n.kind in ('monitoring_water','monitoring_rainfall') then
    return exists(select 1 from public.citizen_weather_push_preferences p where p.device_id=d.id and p.area=n.area);
  end if;
  if n.kind in ('mission','admin_review') and n.details ? 'status' then
    select status into actual_status from public.citizen_sos_requests where reference=n.reference;
    if actual_status is distinct from n.details->>'status' then return false; end if;
  end if;
  return true;
end $$;
revoke all on function public.app_notification_push_is_current(bigint) from public,anon,authenticated;
grant execute on function public.app_notification_push_is_current(bigint) to service_role;

create function public.claim_app_notification_push_batch()
returns table(id bigint,notification_id uuid,device_id uuid,kind text,title text,body text,reference uuid,
  area text,severity text,details jsonb,expires_at timestamptz,role text)
language plpgsql security definer set search_path='' as $$
begin
  return query with due as (
    select q.id from public.app_notification_deliveries q
    where q.delivered_at is null and not q.cancelled and q.attempts<5 and q.next_attempt<=now()
      and public.app_notification_push_is_current(q.id)
    order by q.next_attempt,q.id limit 20 for update of q skip locked
  ), claimed as (
    update public.app_notification_deliveries q set attempts=q.attempts+1,next_attempt=now()+interval '2 minutes'
    from due where q.id=due.id returning q.id,q.notification_id,q.device_id
  ) select q.id,n.id,q.device_id,n.kind,n.title,n.body,n.reference,n.area,n.severity,n.details,n.expires_at,d.app_role
    from claimed q join public.app_notification_events n on n.id=q.notification_id
    join public.citizen_push_devices d on d.id=q.device_id;
end $$;
revoke all on function public.claim_app_notification_push_batch() from public,anon,authenticated;
grant execute on function public.claim_app_notification_push_batch() to service_role;

create function public.queue_chat_app_notification() returns trigger
language plpgsql security definer set search_path='' as $$
declare citizen text; volunteer text; current_status text; recipient text;
begin
  select r.uid,a.volunteer_uid,r.status into citizen,volunteer,current_status
    from public.citizen_sos_requests r join public.sos_mission_assignments a using(reference) where r.reference=new.reference;
  if current_status not in ('assigned','en_route','assistance_in_progress') or citizen is null or volunteer is null
    or not public.app_push_role_allowed(volunteer,'volunteer') then return new; end if;
  if new.sender_uid=citizen and new.sender_role='citizen' then recipient:=volunteer;
  elsif new.sender_uid=volunteer and new.sender_role='volunteer' then recipient:=citizen;
  else return new; end if;
  if recipient=new.sender_uid then return new; end if;
  perform public.enqueue_app_notification(recipient,'chat:'||new.id,'chat','New rescue message',
    'Open RescuFlow to read your message.',new.reference,null,null,
    jsonb_build_object('senderRole',new.sender_role,'messageId',new.id,
      'recipientRole',case when recipient=citizen then 'citizen' else 'volunteer' end),new.created_at+interval '30 minutes');
  return new;
end $$;
revoke all on function public.queue_chat_app_notification() from public,anon,authenticated;
create trigger app_chat_notification after insert on public.sos_messages for each row execute function public.queue_chat_app_notification();

create function public.queue_rescue_app_notifications() returns trigger
language plpgsql security definer set search_path='' as $$
declare recipient text; actor text:=auth.jwt()->>'sub'; event_key text; title text;
begin
  if tg_op='INSERT' then
    if new.status<>'under_review' then return new; end if;
    for recipient in select uid from public.sos_reviewers where uid<>new.uid and uid is distinct from actor loop
      perform public.enqueue_app_notification(recipient,'review:'||new.reference,'admin_review','New SOS request',
        'A rescue request needs review.',new.reference,null,null,jsonb_build_object('status','under_review','audience','admin'));
    end loop;
    return new;
  end if;
  if new.status is not distinct from old.status then return new; end if;
  event_key:='mission:'||new.reference||':'||new.status;
  if new.status='approved' then
    for recipient in select uid from public.volunteer_applications where status='approved' and uid<>new.uid and uid is distinct from actor loop
      perform public.enqueue_app_notification(recipient,event_key,'mission','New rescue case',
        'An approved rescue case is available.',new.reference,null,null,jsonb_build_object('status','approved','audience','volunteer'));
    end loop;
  end if;
  if new.status in ('assigned','en_route','assistance_in_progress','completed','rejected') then
    title:=case new.status when 'assigned' then 'Volunteer assigned' when 'en_route' then 'Volunteer on the way'
      when 'assistance_in_progress' then 'Assistance in progress' when 'completed' then 'Mission completed' else 'SOS rejected' end;
    for recipient in select uid from public.sos_reviewers where uid is distinct from actor loop
      perform public.enqueue_app_notification(recipient,event_key,'mission',title,
        'Open RescuFlow to review the rescue update.',new.reference,null,null,jsonb_build_object('status',new.status,'audience','admin'));
    end loop;
  end if;
  return new;
end $$;
revoke all on function public.queue_rescue_app_notifications() from public,anon,authenticated;
create trigger app_rescue_insert_notification after insert on public.citizen_sos_requests for each row execute function public.queue_rescue_app_notifications();
create trigger app_rescue_status_notification after update of status on public.citizen_sos_requests for each row execute function public.queue_rescue_app_notifications();

-- Legacy Citizen SOS updates keep their original queue, without routing those
-- updates into newly registered Volunteer/Admin browser installations.
create or replace function public.queue_citizen_sos_push() returns trigger
language plpgsql security definer set search_path='' as $$
begin
  if new.status is distinct from old.status and new.status in ('approved','rejected','assigned','en_route','assistance_in_progress','completed') then
    insert into public.citizen_push_queue(device_id,status)
      select id,new.status from public.citizen_push_devices where uid=new.uid and app_role='citizen';
  end if;
  return new;
end $$;
revoke all on function public.queue_citizen_sos_push() from public,anon,authenticated;
notify pgrst,'reload schema';
commit;
