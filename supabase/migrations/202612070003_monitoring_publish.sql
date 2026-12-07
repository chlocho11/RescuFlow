begin;
-- Public observations are allowlisted, immutable drafts remain private, and only
-- confirmed publication invokes notification ingestion in the same transaction.
create table public.monitoring_published_snapshots (
 kind text primary key check(kind in ('water','rainfall','pps')),
 payload jsonb not null, revision bigint not null check(revision>0), published_at timestamptz not null
);
create table public.monitoring_snapshot_drafts (
 id uuid primary key default gen_random_uuid(), owner_uid text not null check(length(owner_uid) between 1 and 128),
 kind text not null check(kind in ('water','rainfall','pps')), payload jsonb not null, readings jsonb not null,
 report jsonb not null, complete boolean not null default false, prepared_at timestamptz not null default clock_timestamp(),
 base_revision bigint not null, published_revision bigint
);
create table public.monitoring_publish_audit (
 command_id uuid primary key, draft_id uuid not null unique references public.monitoring_snapshot_drafts(id),
 actor_uid text not null, result jsonb not null, published_at timestamptz not null
);
create table public.monitoring_capture_claims(uid text primary key, claimed_at timestamptz not null);
create table public.monitoring_pps_observations (
 station_id text primary key, shelter jsonb not null, observed_at timestamptz not null,
 active boolean not null, band integer check(band in (0,50,80,100)), episode_id uuid not null,
 change text check(change in ('opened','closed','capacity')), event_band integer
);
alter table public.monitoring_published_snapshots enable row level security;
alter table public.monitoring_snapshot_drafts enable row level security;
alter table public.monitoring_publish_audit enable row level security;
alter table public.monitoring_capture_claims enable row level security;
alter table public.monitoring_pps_observations enable row level security;
revoke all on public.monitoring_published_snapshots,public.monitoring_snapshot_drafts,public.monitoring_publish_audit,public.monitoring_capture_claims,public.monitoring_pps_observations from public,anon,authenticated;
grant select on public.monitoring_published_snapshots,public.monitoring_snapshot_drafts,public.monitoring_publish_audit,public.monitoring_pps_observations to service_role;

create function public.claim_monitoring_capture(p_uid text) returns boolean
language plpgsql security definer set search_path='' as $$
begin
 if p_uid is null or not exists(select 1 from public.sos_reviewers where uid=p_uid) then raise exception 'SOS reviewer access required.' using errcode='42501'; end if;
 insert into public.monitoring_capture_claims(uid,claimed_at) values(p_uid,clock_timestamp())
 on conflict(uid) do update set claimed_at=excluded.claimed_at
 where public.monitoring_capture_claims.claimed_at<=clock_timestamp()-interval '60 seconds';
 if not found then raise exception 'Wait 60 seconds between monitoring captures.' using errcode='PT429'; end if;
 return true;
end $$;
revoke all on function public.claim_monitoring_capture(text) from public,anon,authenticated;
grant execute on function public.claim_monitoring_capture(text) to service_role;

-- Reject private/unknown keys at every public object boundary. Trusted Edge also
-- validates catalogue identities, source URLs, numbers and source-specific dates.
create function public.validate_monitoring_payload(p_kind text,p jsonb) returns void
language plpgsql immutable set search_path='' as $$
declare row jsonb; keys text[]; field text;
begin
 if p_kind is null or p_kind not in ('water','rainfall','pps') or jsonb_typeof(p) is distinct from 'object'
 or octet_length(p::text)>1048576 or p->'schemaVersion' is distinct from '1'::jsonb
 or jsonb_typeof(p->'retrievedAt') is distinct from 'string'
 or exists(select 1 from jsonb_object_keys(p) k where k not in ('schemaVersion','retrievedAt',case when p_kind='pps' then 'shelters' else 'stations' end,case when p_kind='pps' then 'regions' else 'stations' end)) then
 raise exception 'Invalid public monitoring payload.' using errcode='22023'; end if;
 if jsonb_typeof(p->case when p_kind='pps' then 'shelters' else 'stations' end) is distinct from 'array' then raise exception 'Invalid monitoring rows.' using errcode='22023'; end if;
 if jsonb_array_length(p->case when p_kind='pps' then 'shelters' else 'stations' end)>500 then raise exception 'Too many monitoring rows.' using errcode='22023'; end if;
 for row in select value from jsonb_array_elements(p->case when p_kind='pps' then 'shelters' else 'stations' end) loop
 keys:=case p_kind when 'water' then array['gaugeId','historyKey','retrievedAt','sourceStatus','observedAt','levelM','thresholds','reason']
 when 'rainfall' then array['state','historyKey','retrievedAt','sourceStatus','observedAt','oneHourMm','reason']
 else array['id','state','name','district','mukim','lat','lng','people','families','occupancyPercent','openedLabel','sourceUpdatedAt','sourceUrl','disaster','active'] end;
 if jsonb_typeof(row) is distinct from 'object' or exists(select 1 from jsonb_object_keys(row) k where not(k=any(keys))) then raise exception 'Invalid public monitoring row.' using errcode='22023'; end if;
 -- Allowed keys must also have their documented scalar types: nested objects
 -- in known fields must never become a vehicle for publishing private records.
 for field in select jsonb_object_keys(row) loop
 if field='thresholds' then continue; end if;
 if field in ('levelM','oneHourMm','people','families','occupancyPercent','lat','lng') then
 if jsonb_typeof(row->field) not in ('number','null') then raise exception 'Invalid numeric monitoring field.' using errcode='22023'; end if;
 elsif field='active' then
 if jsonb_typeof(row->field)<>'boolean' then raise exception 'Invalid monitoring active field.' using errcode='22023'; end if;
 else
 if jsonb_typeof(row->field) not in ('string','null') or length(row->>field)>300 then raise exception 'Invalid public text field.' using errcode='22023'; end if;
 end if;
 end loop;
 if row ? 'reason' and (jsonb_typeof(row->'reason') is distinct from 'string' or length(row->>'reason')>200 or row->>'reason' ~ '[[:cntrl:]<>]') then raise exception 'Invalid public reason.' using errcode='22023'; end if;
 if p_kind='pps' then
 if jsonb_typeof(row->'id') is distinct from 'string' or length(row->>'id') not between 1 and 100
 or jsonb_typeof(row->'name') is distinct from 'string' or length(row->>'name') not between 1 and 200
 or jsonb_typeof(row->'active') is distinct from 'boolean'
 or jsonb_typeof(row->'lat') is distinct from 'number' or jsonb_typeof(row->'lng') is distinct from 'number'
 or not ((row->>'lat')::numeric between -90 and 90 and (row->>'lng')::numeric between -180 and 180)
 or (row->'occupancyPercent' is not null and row->'occupancyPercent'<>'null'::jsonb and (jsonb_typeof(row->'occupancyPercent')<>'number' or (row->>'occupancyPercent')::numeric<0)) then
 raise exception 'Invalid shelter identity or occupancy.' using errcode='22023'; end if;
 else
 if jsonb_typeof(row->'historyKey') is distinct from 'string' or length(row->>'historyKey') not between 1 and 100
 or (p_kind='water' and jsonb_typeof(row->'gaugeId') is distinct from 'string') then raise exception 'Invalid station identity.' using errcode='22023'; end if;
 if row->>'sourceStatus' is null or row->>'sourceStatus' not in ('read','unavailable')
 or jsonb_typeof(row->'retrievedAt') is distinct from 'string'
 or jsonb_typeof(row->'observedAt') not in ('string','null')
 or jsonb_typeof(row->case when p_kind='water' then 'levelM' else 'oneHourMm' end) not in ('number','null') then raise exception 'Invalid public observation fields.' using errcode='22023'; end if;
 if p_kind='water' and row->'thresholds' is not null and row->'thresholds'<>'null'::jsonb then
 if jsonb_typeof(row->'thresholds')<>'object' or exists(select 1 from jsonb_object_keys(row->'thresholds') k where k not in ('alertM','warningM','dangerM')) or exists(select 1 from jsonb_each(row->'thresholds') v where jsonb_typeof(v.value)<>'number') then raise exception 'Invalid public thresholds.' using errcode='22023'; end if;
 end if;
 end if;
 end loop;
 if exists(select 1 from jsonb_array_elements(p->case when p_kind='pps' then 'shelters' else 'stations' end) r group by case when p_kind='pps' then r->>'id' else coalesce(r->>'state','')||':'||(r->>'historyKey') end having count(*)>1) then raise exception 'Duplicate monitoring row.' using errcode='22023'; end if;
 if p_kind='pps' then
 if jsonb_typeof(p->'regions') is distinct from 'array' or jsonb_array_length(p->'regions')>20 then raise exception 'Invalid regions.' using errcode='22023'; end if;
 for row in select value from jsonb_array_elements(p->'regions') loop
 if jsonb_typeof(row)<>'object' or exists(select 1 from jsonb_object_keys(row) k where k not in ('state','sourceUrl','sourceUpdatedAt')) or jsonb_typeof(row->'state') is distinct from 'string' or jsonb_typeof(row->'sourceUrl') is distinct from 'string' or jsonb_typeof(row->'sourceUpdatedAt') not in ('string','null') then raise exception 'Invalid public region.' using errcode='22023'; end if;
 end loop;
 end if;
end $$;
revoke all on function public.validate_monitoring_payload(text,jsonb) from public,anon,authenticated;

create function public.monitoring_row_time(r jsonb,p_kind text) returns timestamptz
language plpgsql immutable set search_path='' as $$
begin
 return (r->>case when p_kind='pps' then 'sourceUpdatedAt' else 'observedAt' end)::timestamptz;
exception when others then return null;
end $$;
revoke all on function public.monitoring_row_time(jsonb,text) from public,anon,authenticated;

create function public.stage_monitoring_snapshot(p_uid text,p_kind text,p_payload jsonb,p_readings jsonb,p_report jsonb,p_complete boolean default false)
returns jsonb language plpgsql security definer set search_path='' as $$
declare d public.monitoring_snapshot_drafts%rowtype; prior public.monitoring_published_snapshots%rowtype;
 rows jsonb; oldrow jsonb; newrow jsonb; key text; field text; valid boolean; closure_time timestamptz;
begin
 if not exists(select 1 from public.sos_reviewers where uid=p_uid) then raise exception 'SOS reviewer access required.' using errcode='42501'; end if;
 perform public.validate_monitoring_payload(p_kind,p_payload);
 if jsonb_typeof(p_readings) is distinct from 'array' or jsonb_array_length(p_readings)>400 or octet_length(p_readings::text)>262144
 or jsonb_typeof(p_report) is distinct from 'object' or octet_length(p_report::text)>16384 then raise exception 'Invalid monitoring draft.' using errcode='22023'; end if;
 select * into prior from public.monitoring_published_snapshots where kind=p_kind;
 field:=case when p_kind='pps' then 'shelters' else 'stations' end;
 rows:=p_payload->field;
 -- Failed/older partial observations cannot replace a previously usable reading.
 for oldrow in select value from jsonb_array_elements(coalesce(prior.payload->field,'[]'::jsonb)) loop
 key:=case when p_kind='pps' then oldrow->>'id' else coalesce(oldrow->>'state','')||':'||(oldrow->>'historyKey') end;
 select r into newrow from jsonb_array_elements(rows) r where (case when p_kind='pps' then r->>'id' else coalesce(r->>'state','')||':'||(r->>'historyKey') end)=key;
 valid:=newrow is not null and public.monitoring_row_time(newrow,p_kind) is not null
 and public.monitoring_row_time(newrow,p_kind)<=clock_timestamp()
 and (public.monitoring_row_time(oldrow,p_kind) is null or public.monitoring_row_time(newrow,p_kind)>public.monitoring_row_time(oldrow,p_kind));
 if p_kind<>'pps' then valid:=valid and newrow->>'sourceStatus'='read' and jsonb_typeof(newrow->case when p_kind='water' then 'levelM' else 'oneHourMm' end)='number'; end if;
 closure_time:=null;
 if p_kind='pps' and p_complete is true and newrow is null then
 select public.monitoring_row_time(r,'pps') into closure_time from jsonb_array_elements(p_payload->'regions') r where r->>'state'=oldrow->>'state';
 end if;
 if not coalesce(valid,false) and not(coalesce(p_kind='pps' and p_complete is true and newrow is null and closure_time<=clock_timestamp() and closure_time>clock_timestamp()-interval '30 minutes' and closure_time>public.monitoring_row_time(oldrow,'pps'),false)) then
 select coalesce(jsonb_agg(r),'[]'::jsonb) into rows from jsonb_array_elements(rows) r where (case when p_kind='pps' then r->>'id' else coalesce(r->>'state','')||':'||(r->>'historyKey') end)<>key;
 rows:=rows||jsonb_build_array(oldrow);
 end if;
 end loop;
 p_payload:=jsonb_set(p_payload,array[field],rows);
 perform public.validate_monitoring_payload(p_kind,p_payload);
 insert into public.monitoring_snapshot_drafts(owner_uid,kind,payload,readings,report,complete,base_revision)
 values(p_uid,p_kind,p_payload,p_readings,p_report,p_kind='pps' and coalesce(p_complete,false),coalesce(prior.revision,0)) returning * into d;
 return jsonb_build_object('id',d.id,'kind',d.kind,'payload',d.payload,'report',d.report,'preparedAt',d.prepared_at,'baseRevision',d.base_revision);
end $$;
revoke all on function public.stage_monitoring_snapshot(text,text,jsonb,jsonb,jsonb,boolean) from public,anon,authenticated;
grant execute on function public.stage_monitoring_snapshot(text,text,jsonb,jsonb,jsonb,boolean) to service_role;

create function public.get_monitoring_snapshot(p_kind text) returns jsonb
language plpgsql stable security definer set search_path='' as $$
begin
 if p_kind is null or p_kind not in ('water','rainfall','pps') then raise exception 'Invalid monitoring kind.' using errcode='22023'; end if;
 return (select jsonb_build_object('kind',kind,'payload',payload,'revision',revision,'publishedAt',published_at) from public.monitoring_published_snapshots where kind=p_kind);
end $$;
revoke all on function public.get_monitoring_snapshot(text) from public;
grant execute on function public.get_monitoring_snapshot(text) to anon,authenticated,service_role;

create function public.get_admin_monitoring_state(p_uid text) returns jsonb
language plpgsql stable security definer set search_path='' as $$
begin
 if not public.firebase_owner(p_uid) or not exists(select 1 from public.sos_reviewers where uid=p_uid) then raise exception 'SOS reviewer access required.' using errcode='42501'; end if;
 return jsonb_build_object('published',(select coalesce(jsonb_agg(jsonb_build_object('kind',kind,'payload',payload,'revision',revision,'publishedAt',published_at) order by kind),'[]'::jsonb) from public.monitoring_published_snapshots),
 'drafts',(select coalesce(jsonb_agg(jsonb_build_object('id',id,'kind',kind,'payload',payload,'report',report,'preparedAt',prepared_at,'baseRevision',base_revision) order by prepared_at desc),'[]'::jsonb) from (select * from public.monitoring_snapshot_drafts where owner_uid=p_uid and published_revision is null and prepared_at>now()-interval '30 minutes' order by prepared_at desc limit 20) d));
end $$;
revoke all on function public.get_admin_monitoring_state(text) from public,anon;
grant execute on function public.get_admin_monitoring_state(text) to authenticated;

create function public.get_monitoring_snapshot_versions() returns jsonb
language sql stable security definer set search_path='' as $$
 select coalesce(jsonb_agg(jsonb_build_object('kind',kind,'revision',revision,'publishedAt',published_at) order by kind),'[]'::jsonb) from public.monitoring_published_snapshots;
$$;
revoke all on function public.get_monitoring_snapshot_versions() from public;
grant execute on function public.get_monitoring_snapshot_versions() to anon,authenticated,service_role;

alter table public.app_notification_events drop constraint app_notification_events_kind_check;
alter table public.app_notification_events add constraint app_notification_events_kind_check check(kind in ('chat','mission','admin_review','monitoring_water','monitoring_rainfall','pps'));
-- Preserve all existing rescue eligibility logic and extend only monitoring kinds.
create or replace function public.app_notification_recipient_allowed(p_notification_id uuid,p_uid text) returns boolean
language plpgsql stable security definer set search_path='' as $$
declare n public.app_notification_events%rowtype; r public.citizen_sos_requests%rowtype; assignee text;
begin
  select * into n from public.app_notification_events where id=p_notification_id and recipient_uid=p_uid;
  if n.id is null then return false; end if;
  if n.kind in ('monitoring_water','monitoring_rainfall','pps') then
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
create or replace function public.app_notification_device_role_matches(p_notification_id uuid,p_role text) returns boolean
language sql stable security definer set search_path='' as $$
  select case when n.kind in ('monitoring_water','monitoring_rainfall','pps') then p_role in ('citizen','volunteer','admin')
    when n.kind='admin_review' or n.details->>'audience'='admin' then p_role='admin'
    when n.kind='mission' then p_role='volunteer'
    when n.kind='chat' then p_role=case when r.uid=n.recipient_uid then 'citizen' else 'volunteer' end
    else false end
  from public.app_notification_events n left join public.citizen_sos_requests r on r.reference=n.reference
  where n.id=p_notification_id
$$;
create or replace function public.enqueue_app_notification(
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
      and (n.kind not in ('monitoring_water','monitoring_rainfall','pps') or exists(
        select 1 from public.citizen_weather_push_preferences p where p.device_id=d.id and p.area=n.area))
    on conflict(notification_id,device_id) do nothing;
  return event_id;
end $$;
create or replace function public.set_app_push_device(p_uid text,p_endpoint text,p_p256dh text,p_auth text,p_enabled boolean,p_role text)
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
        and (n.kind not in ('monitoring_water','monitoring_rainfall','pps') or exists(
          select 1 from public.citizen_weather_push_preferences p where p.device_id=device and p.area=n.area))
      on conflict(notification_id,device_id) do nothing;
  end if;
  return saved;
end $$;
create or replace function public.list_app_notifications(p_uid text,p_limit integer default 100) returns jsonb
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
      and (n.kind in ('monitoring_water','monitoring_rainfall','pps') or n.created_at>now()-interval '7 days')
      and public.app_notification_recipient_allowed(n.id,p_uid)
    order by n.created_at desc,n.id limit p_limit
  ) visible;
  return result;
end $$;
create or replace function public.app_notification_push_is_current(p_id bigint) returns boolean
language plpgsql stable security definer set search_path='' as $$
declare n public.app_notification_events%rowtype; d public.citizen_push_devices%rowtype; actual_status text;
begin
  select e.* into n from public.app_notification_deliveries q join public.app_notification_events e on e.id=q.notification_id
    where q.id=p_id and q.delivered_at is null and not q.cancelled;
  select p.* into d from public.app_notification_deliveries q join public.citizen_push_devices p on p.id=q.device_id where q.id=p_id;
  if n.id is null or d.id is null or n.expires_at<=now() or n.recipient_uid<>d.uid
    or not public.app_push_role_allowed(d.uid,d.app_role) or not public.app_notification_recipient_allowed(n.id,d.uid)
    or not coalesce(public.app_notification_device_role_matches(n.id,d.app_role),false) then return false; end if;
  if n.kind in ('monitoring_water','monitoring_rainfall','pps') then
    return exists(select 1 from public.citizen_weather_push_preferences p where p.device_id=d.id and p.area=n.area);
  end if;
  if n.kind in ('mission','admin_review') and n.details ? 'status' then
    select status into actual_status from public.citizen_sos_requests where reference=n.reference;
    if actual_status is distinct from n.details->>'status' then return false; end if;
  end if;
  return true;
end $$;
create or replace function public.queue_monitoring_preference_events() returns trigger
language plpgsql security definer set search_path='' as $$
declare station_id text;
begin
  if TG_OP='UPDATE' then
    if new.area is not distinct from old.area then return new; end if;
  end if;
  -- Cancel only this installation's old-town monitoring deliveries. Other
  -- installations of the same UID retain their independently selected towns.
  update public.app_notification_deliveries d set cancelled=true
    from public.app_notification_events e where d.notification_id=e.id and d.device_id=new.device_id
      and e.kind in ('monitoring_water','monitoring_rainfall','pps') and e.area is distinct from new.area and d.delivered_at is null;
  for station_id in select o.station_id from public.monitoring_station_observations o
    where o.severity is not null and o.observed_at<=now() and o.observed_at>now()-interval '30 minutes'
  loop perform public.queue_monitoring_station_events(station_id); end loop;
  for station_id in select o.station_id from public.monitoring_pps_observations o
    where o.change is not null and o.observed_at<=now() and o.observed_at>now()-interval '30 minutes'
  loop perform public.queue_monitoring_pps_events(station_id); end loop;
  -- An explicit return to this town resumes its still-current undelivered row.
  -- Delivered episodes stay deduplicated; attempts and lease are never reset.
  update public.app_notification_deliveries q set cancelled=false
    from public.app_notification_events e,public.citizen_push_devices d
    where q.notification_id=e.id and q.device_id=new.device_id and d.id=q.device_id
      and e.recipient_uid=d.uid and q.cancelled and q.delivered_at is null
      and e.kind in ('monitoring_water','monitoring_rainfall','pps') and e.area=new.area
      and public.app_push_role_allowed(d.uid,d.app_role)
      and public.app_notification_device_role_matches(e.id,d.app_role)
      and public.monitoring_app_notification_is_current(e.id);
  return new;
end;
$$;

alter function public.monitoring_app_notification_is_current(uuid) rename to monitoring_station_notification_is_current;
create function public.monitoring_app_notification_is_current(p_notification_id uuid) returns boolean
language sql stable security definer set search_path='' as $$
 select public.monitoring_station_notification_is_current(p_notification_id) or exists(
 select 1 from public.app_notification_events e join public.monitoring_pps_observations o on o.station_id=e.details->>'stationId'
 join public.monitoring_towns t on t.area=e.area where e.id=p_notification_id and e.kind='pps'
 and e.expires_at>now() and o.observed_at<=now() and o.observed_at>now()-interval '30 minutes'
 and e.details->>'episodeId'=o.episode_id::text and o.change is not null
 and public.monitoring_distance_km(t.latitude,t.longitude,(o.shelter->>'lat')::double precision,(o.shelter->>'lng')::double precision)<=30
 and exists(select 1 from public.citizen_weather_push_preferences p join public.citizen_push_devices d on d.id=p.device_id
 where d.uid=e.recipient_uid and p.area=e.area and public.app_push_role_allowed(d.uid,d.app_role)));
$$;
revoke all on function public.monitoring_app_notification_is_current(uuid) from public,anon,authenticated;
grant execute on function public.monitoring_app_notification_is_current(uuid) to service_role;

create function public.queue_monitoring_pps_events(p_station_id text) returns integer
language plpgsql security definer set search_path='' as $$
declare o public.monitoring_pps_observations%rowtype; r record; distance double precision; facts jsonb; n integer:=0; eid uuid; ek text; title text; body text;
begin
 select * into o from public.monitoring_pps_observations where station_id=p_station_id;
 if o.station_id is null or o.change is null or o.observed_at>now() or o.observed_at<=now()-interval '30 minutes' then return 0; end if;
 for r in select distinct d.uid,p.area,t.latitude,t.longitude from public.citizen_weather_push_preferences p join public.citizen_push_devices d on d.id=p.device_id join public.monitoring_towns t on t.area=p.area where public.app_push_role_allowed(d.uid,d.app_role) loop
 distance:=public.monitoring_distance_km(r.latitude,r.longitude,(o.shelter->>'lat')::double precision,(o.shelter->>'lng')::double precision);
 if distance>30 then continue; end if;
 ek:='pps:'||o.station_id||':'||o.episode_id::text||':'||r.area;
 facts:=jsonb_build_object('stationId',o.station_id,'stationName',o.shelter->>'name','kind','pps','change',o.change,'band',o.event_band,'occupancyPercent',o.shelter->'occupancyPercent','distanceKm',distance,'area',r.area,'episodeId',o.episode_id,'observedAt',o.observed_at);
 title:=case o.change when 'opened' then 'PPS listed as open' when 'closed' then 'PPS no longer listed as open' else 'PPS occupancy reached '||o.event_band::text||'%' end;
 body:=left(o.shelter->>'name',120)||' · approximately '||round(distance::numeric,1)::text||' km from '||r.area||'. Open RescuFlow for PPS details.';
 if not exists(select 1 from public.app_notification_events where recipient_uid=r.uid and event_key=ek) then n:=n+1; end if;
 eid:=public.enqueue_app_notification(r.uid,ek,'pps',title,body,null,r.area,case when o.change='capacity' and o.event_band=100 then 'danger' when o.change='capacity' and o.event_band=80 then 'warning' else null end,facts,o.observed_at+interval '30 minutes');
 if eid is not null then update public.app_notification_events set details=facts,expires_at=o.observed_at+interval '30 minutes' where id=eid; end if;
 end loop;
 return n;
end $$;
revoke all on function public.queue_monitoring_pps_events(text) from public,anon,authenticated;

create function public.ingest_monitoring_pps(p_payload jsonb,p_complete boolean) returns jsonb
language plpgsql security definer set search_path='' as $$
declare row jsonb; prior public.monitoring_pps_observations%rowtype; at_time timestamptz; band integer; change text; event_band integer; episode uuid; notifications integer:=0; active boolean; occupancy numeric; region jsonb;
begin
 perform public.validate_monitoring_payload('pps',p_payload);
 for row in select value from jsonb_array_elements(p_payload->'shelters') loop
 at_time:=public.monitoring_row_time(row,'pps');
 if at_time is null or at_time>now() then continue; end if;
 select * into prior from public.monitoring_pps_observations where station_id=row->>'id' for update;
 if prior.station_id is not null and at_time<=prior.observed_at then continue; end if;
 active:=(row->>'active')::boolean; occupancy:=(row->>'occupancyPercent')::numeric;
 band:=case when occupancy is null then null when occupancy>=100 then 100 when occupancy>=80 then 80 when occupancy>=50 then 50 else 0 end;
 change:=null; event_band:=null; episode:=gen_random_uuid();
 if active and (prior.station_id is null or not prior.active) then
 if band>=50 then change:='capacity'; event_band:=band; else change:='opened'; end if;
 elsif not active and prior.active then change:='closed';
 elsif active and band>coalesce(prior.band,0) then change:='capacity'; event_band:=band;
 elsif active=prior.active and band=prior.band then change:=prior.change; event_band:=prior.event_band; episode:=prior.episode_id;
 end if;
 insert into public.monitoring_pps_observations(station_id,shelter,observed_at,active,band,change,event_band,episode_id)
 values(row->>'id',row,at_time,active,coalesce(band,prior.band),change,event_band,episode)
 on conflict(station_id) do update set shelter=excluded.shelter,observed_at=excluded.observed_at,active=excluded.active,band=excluded.band,change=excluded.change,event_band=excluded.event_band,episode_id=excluded.episode_id;
 notifications:=notifications+public.queue_monitoring_pps_events(row->>'id');
 end loop;
 if p_complete is true then
 for prior in select * from public.monitoring_pps_observations o where o.active and not exists(select 1 from jsonb_array_elements(p_payload->'shelters') r where r->>'id'=o.station_id) for update loop
 select r into region from jsonb_array_elements(p_payload->'regions') r where r->>'state'=prior.shelter->>'state';
 at_time:=public.monitoring_row_time(region,'pps');
 -- Completeness is service-asserted; closure additionally needs a newer, fresh
 -- timestamp from the relevant official regional list, never the fetch clock.
 if at_time is null or at_time>now() or at_time<=now()-interval '30 minutes' or at_time<=prior.observed_at then continue; end if;
 update public.monitoring_pps_observations set active=false,observed_at=at_time,change='closed',event_band=null,episode_id=gen_random_uuid(),shelter=jsonb_set(shelter,'{active}','false') where station_id=prior.station_id;
 notifications:=notifications+public.queue_monitoring_pps_events(prior.station_id);
 end loop;
 end if;
 update public.app_notification_deliveries q set cancelled=true from public.app_notification_events e where e.id=q.notification_id and e.kind='pps' and q.delivered_at is null and not public.monitoring_app_notification_is_current(e.id);
 return jsonb_build_object('notifications',notifications);
end $$;
revoke all on function public.ingest_monitoring_pps(jsonb,boolean) from public,anon,authenticated;

create function public.publish_monitoring_snapshot(p_uid text,p_draft_id uuid,p_command_id uuid) returns jsonb
language plpgsql security definer set search_path='' as $$
declare d public.monitoring_snapshot_drafts%rowtype; a public.monitoring_publish_audit%rowtype; revision bigint; published_at timestamptz; result jsonb; ingestion jsonb;
begin
 if auth.jwt()->>'role' is distinct from 'service_role' or not exists(select 1 from public.sos_reviewers where uid=p_uid) then raise exception 'SOS reviewer access required.' using errcode='42501'; end if;
 if p_draft_id is null or p_command_id is null then raise exception 'Draft and command required.' using errcode='22023'; end if;
 perform pg_advisory_xact_lock(hashtextextended('rescuflow:monitoring-command:'||p_command_id::text,0));
 select * into a from public.monitoring_publish_audit where command_id=p_command_id;
 if found then
 if a.actor_uid<>p_uid or a.draft_id<>p_draft_id then raise exception 'Publish command already used.' using errcode='PT409'; end if;
 return a.result||jsonb_build_object('alreadyPublished',true);
 end if;
 select * into d from public.monitoring_snapshot_drafts where id=p_draft_id for update;
 if d.id is null or d.owner_uid<>p_uid then raise exception 'Own monitoring draft required.' using errcode='42501'; end if;
 if d.published_revision is not null then
 select * into a from public.monitoring_publish_audit where draft_id=d.id;
 return a.result||jsonb_build_object('alreadyPublished',true);
 end if;
 if d.prepared_at<=clock_timestamp()-interval '30 minutes' then raise exception 'Monitoring draft expired. Prepare a fresh preview.' using errcode='PT409'; end if;
 perform pg_advisory_xact_lock(hashtextextended('rescuflow:monitoring-publish:'||d.kind,0));
 select s.revision into revision from public.monitoring_published_snapshots s where s.kind=d.kind;
 if coalesce(revision,0)<>d.base_revision then raise exception 'Published readings changed. Prepare a fresh preview.' using errcode='PT409'; end if;
 revision:=coalesce(revision,0)+1; published_at:=clock_timestamp();
 if d.kind='pps' then ingestion:=public.ingest_monitoring_pps(d.payload,d.complete);
 else ingestion:=public.ingest_monitoring_snapshot('publish:'||d.id::text,d.readings); end if;
 insert into public.monitoring_published_snapshots(kind,payload,revision,published_at) values(d.kind,d.payload,revision,published_at)
 on conflict(kind) do update set payload=excluded.payload,revision=excluded.revision,published_at=excluded.published_at;
 update public.monitoring_snapshot_drafts set published_revision=revision where id=d.id;
 result:=jsonb_build_object('kind',d.kind,'revision',revision,'publishedAt',published_at,'report',d.report||jsonb_build_object('ingestion',ingestion),'alreadyPublished',false);
 insert into public.monitoring_publish_audit(command_id,draft_id,actor_uid,result,published_at) values(p_command_id,d.id,p_uid,result,published_at);
 return result;
end $$;
revoke all on function public.publish_monitoring_snapshot(text,uuid,uuid) from public,anon,authenticated;
grant execute on function public.publish_monitoring_snapshot(text,uuid,uuid) to service_role;
notify pgrst,'reload schema';
commit;
