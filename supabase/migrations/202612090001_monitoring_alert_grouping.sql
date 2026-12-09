begin;
-- Group only public monitoring data. Rescue/chat delivery contracts are unchanged.
create table public.monitoring_group_push_state (
 recipient_uid text not null, area text not null, kind text not null check(kind in ('water','rainfall','pps')),
 last_pushed_at timestamptz not null, primary key(recipient_uid,area,kind)
);
alter table public.monitoring_group_push_state enable row level security;
revoke all on public.monitoring_group_push_state from public,anon,authenticated;
-- Stop pending legacy station bursts, preserve every event and delivered receipt.
update public.app_notification_deliveries q set cancelled=true
 from public.app_notification_events e where e.id=q.notification_id and q.delivered_at is null
 and e.kind in ('monitoring_water','monitoring_rainfall','pps') and not coalesce((e.details->>'grouped')::boolean,false);

create or replace function public.queue_monitoring_station_events(p_station_id text) returns integer
language sql security definer set search_path='' as $$ select 0 $$;
create or replace function public.queue_monitoring_pps_events(p_station_id text) returns integer
language sql security definer set search_path='' as $$ select 0 $$;

create function public.queue_monitoring_group_events_for(p_kind text,p_batch text,p_candidates jsonb,p_uid text,p_area text) returns integer
language plpgsql security definer set search_path='' as $$
declare r record; group_rows jsonb; nearest jsonb; members jsonb; facts jsonb; event_kind text; sev text;
 wc int; dc int; c50 int; c80 int; c100 int; opened int; closed int; total int;
 eid uuid; ek text; title text; body text; expiry timestamptz; last_push timestamptz; push_ok boolean; created int:=0;
begin
 if p_kind not in ('water','rainfall','pps') or jsonb_typeof(p_candidates)<>'array' or jsonb_array_length(p_candidates)>500 then raise exception 'Invalid monitoring group'; end if;
 event_kind:=case p_kind when 'water' then 'monitoring_water' when 'rainfall' then 'monitoring_rainfall' else 'pps' end;
 for r in select distinct d.uid,p.area,t.latitude,t.longitude from public.citizen_weather_push_preferences p
 join public.citizen_push_devices d on d.id=p.device_id join public.monitoring_towns t on t.area=p.area
 where public.app_push_role_allowed(d.uid,d.app_role) and (p_uid is null or d.uid=p_uid) and (p_area is null or p.area=p_area) order by d.uid,p.area loop
 select jsonb_agg(v||jsonb_build_object('distanceKm',distance) order by distance,v->>'stationId') into group_rows
 from (select v,public.monitoring_distance_km(r.latitude,r.longitude,(v->>'lat')::float8,(v->>'lng')::float8) distance
 from jsonb_array_elements(p_candidates) v where (v->>'observedAt')::timestamptz<=now()
 and (v->>'observedAt')::timestamptz>now()-interval '30 minutes') q where distance<=10;
 if group_rows is null then continue; end if;
 nearest:=group_rows->0; total:=jsonb_array_length(group_rows);
 select count(*) filter(where v->>'severity'='warning'),count(*) filter(where v->>'severity'='danger'),
 count(*) filter(where v->>'change'='capacity' and v->>'band'='50'),
 count(*) filter(where v->>'change'='capacity' and v->>'band'='80'),
 count(*) filter(where v->>'change'='capacity' and v->>'band'='100'),
 count(*) filter(where v->>'change'='opened'),count(*) filter(where v->>'change'='closed'),
 min((v->>'observedAt')::timestamptz)+interval '30 minutes',
 jsonb_agg(jsonb_build_object('stationId',v->>'stationId','episodeId',v->>'episodeId','severity',v->>'severity') order by v->>'stationId')
 into wc,dc,c50,c80,c100,opened,closed,expiry,members from jsonb_array_elements(group_rows) v;
 sev:=case when dc>0 then 'danger' when wc>0 then 'warning' else null end;
 ek:='monitoring-group:'||p_kind||':'||md5(p_batch||':'||members::text)||':'||r.area;
 if exists(select 1 from public.app_notification_events where recipient_uid=r.uid and event_key=ek) then continue; end if;
 perform pg_advisory_xact_lock(hashtextextended('monitoring-group:'||r.uid||':'||r.area||':'||p_kind,0));
 if exists(select 1 from public.app_notification_events where recipient_uid=r.uid and event_key=ek) then continue; end if;
 select last_pushed_at into last_push from public.monitoring_group_push_state where recipient_uid=r.uid and area=r.area and kind=p_kind;
 push_ok:=dc>0 or (p_kind='pps' and (opened+closed)>0) or ((wc>0) and (last_push is null or last_push<=now()-interval '60 minutes'));
 facts:=jsonb_build_object('grouped',true,'kind',p_kind,'stationId',nearest->>'stationId','stationName',nearest->>'stationName',
 'distanceKm',nearest->'distanceKm','area',r.area,'warningCount',wc,'dangerCount',dc,'totalCount',total,
 'capacity50Count',c50,'capacity80Count',c80,'capacity100Count',c100,'openedCount',opened,'closedCount',closed,
 'members',members,'pushEligible',push_ok);
 title:=case p_kind when 'water' then 'Water level near ' when 'rainfall' then 'Rainfall near ' else 'PPS update near ' end||r.area;
 body:=case when p_kind='pps' then total::text||' nearby PPS update'||case when total=1 then '' else 's' end
 else dc::text||' at Danger / '||wc::text||' at Warning' end||'. Nearest affected '||case when p_kind='pps' then 'PPS' else 'station' end||': '||round((nearest->>'distanceKm')::numeric,1)::text||' km from '||r.area||'.';
 -- Pending older groups cannot arrive after a newer grouped update.
 update public.app_notification_deliveries d set cancelled=true from public.app_notification_events e
 where d.notification_id=e.id and e.recipient_uid=r.uid and e.area=r.area and e.kind=event_kind and d.delivered_at is null and push_ok;
 eid:=public.enqueue_app_notification(r.uid,ek,event_kind,title,body,null,r.area,sev,facts,expiry);
 if eid is not null then
 created:=created+1;
 if push_ok then insert into public.monitoring_group_push_state values(r.uid,r.area,p_kind,now())
 on conflict(recipient_uid,area,kind) do update set last_pushed_at=excluded.last_pushed_at; end if;
 end if;
 end loop;
 return created;
end $$;
revoke all on function public.queue_monitoring_group_events_for(text,text,jsonb,text,text) from public,anon,authenticated,service_role;
create function public.queue_monitoring_group_events(p_kind text,p_batch text,p_candidates jsonb) returns integer
language sql security definer set search_path='' as $$ select public.queue_monitoring_group_events_for(p_kind,p_batch,p_candidates,null,null) $$;
revoke all on function public.queue_monitoring_group_events(text,text,jsonb) from public,anon,authenticated,service_role;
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
    where n.id=event_id and coalesce(n.details->>'pushEligible','true')<>'false' and public.app_push_role_allowed(d.uid,d.app_role)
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
        and coalesce(n.details->>'pushEligible','true')<>'false' and n.read_at is null and n.expires_at>now() and public.app_notification_recipient_allowed(n.id,p_uid)
        and public.app_notification_device_role_matches(n.id,p_role)
        and (n.kind not in ('monitoring_water','monitoring_rainfall','pps') or exists(
          select 1 from public.citizen_weather_push_preferences p where p.device_id=device and p.area=n.area))
      on conflict(notification_id,device_id) do nothing;
  end if;
  return saved;
end $$;
create or replace function public.app_notification_push_is_current(p_id bigint) returns boolean
language plpgsql stable security definer set search_path='' as $$
declare n public.app_notification_events%rowtype; d public.citizen_push_devices%rowtype; actual_status text;
begin
  select e.* into n from public.app_notification_deliveries q join public.app_notification_events e on e.id=q.notification_id
    where q.id=p_id and q.delivered_at is null and not q.cancelled;
  select p.* into d from public.app_notification_deliveries q join public.citizen_push_devices p on p.id=q.device_id where q.id=p_id;
  if coalesce(n.details->>'pushEligible','true')='false' then return false; end if;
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

alter function public.ingest_monitoring_snapshot(text,jsonb) rename to ingest_monitoring_snapshot_stations;
revoke all on function public.ingest_monitoring_snapshot_stations(text,jsonb) from public,anon,authenticated,service_role;
create function public.ingest_monitoring_snapshot(p_snapshot_id text,p_readings jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare before_rows jsonb; prior_exists boolean; v_result jsonb; candidates jsonb; k text; n int:=0;
begin
 perform pg_advisory_xact_lock(hashtextextended('rescuflow:monitoring-ingestion',0));
 select exists(select 1 from public.monitoring_snapshot_ingestions where snapshot_id=p_snapshot_id) into prior_exists;
 select coalesce(jsonb_object_agg(station_id,jsonb_build_object('severity',severity,'observedAt',observed_at)),'{}') into before_rows from public.monitoring_station_observations;
 v_result:=public.ingest_monitoring_snapshot_stations(p_snapshot_id,p_readings);
 if prior_exists then return v_result; end if;
 for k in select distinct value->>'kind' from jsonb_array_elements(p_readings) loop
 select coalesce(jsonb_agg(jsonb_build_object('stationId',c.station_id,'stationName',c.station_name,'lat',c.latitude,'lng',c.longitude,
 'severity',o.severity,'episodeId',o.episode_id,'observedAt',o.observed_at)),'[]') into candidates
 from public.monitoring_station_observations o join public.monitoring_station_catalogue c using(station_id)
 where c.kind=k and o.source_snapshot=p_snapshot_id and o.severity is not null
 and (not before_rows ? o.station_id or before_rows->o.station_id->>'severity' is null
 or (o.severity='danger' and before_rows->o.station_id->>'severity'='warning'));
 n:=n+public.queue_monitoring_group_events(k,p_snapshot_id,candidates);
 end loop;
 v_result:=v_result||jsonb_build_object('notifications',n,'eventsCreated',n);
 update public.monitoring_snapshot_ingestions set result=v_result where snapshot_id=p_snapshot_id;
 return v_result;
end $$;
revoke all on function public.ingest_monitoring_snapshot(text,jsonb) from public,anon,authenticated;
grant execute on function public.ingest_monitoring_snapshot(text,jsonb) to service_role;

alter function public.ingest_monitoring_pps(jsonb,boolean) rename to ingest_monitoring_pps_stations;
revoke all on function public.ingest_monitoring_pps_stations(jsonb,boolean) from public,anon,authenticated,service_role;
create function public.ingest_monitoring_pps(p_payload jsonb,p_complete boolean) returns jsonb
language plpgsql security definer set search_path='' as $$
declare before_rows jsonb; candidates jsonb; n int;
begin
 perform pg_advisory_xact_lock(hashtextextended('rescuflow:pps-ingestion',0));
 select coalesce(jsonb_object_agg(station_id,episode_id::text),'{}') into before_rows from public.monitoring_pps_observations;
 perform public.ingest_monitoring_pps_stations(p_payload,p_complete);
 select coalesce(jsonb_agg(jsonb_build_object('stationId',o.station_id,'stationName',o.shelter->>'name','lat',o.shelter->'lat','lng',o.shelter->'lng',
 'severity',case when o.change='capacity' and o.event_band=100 then 'danger' when o.change='capacity' and o.event_band=80 then 'warning' else null end,
 'change',o.change,'band',o.event_band,'episodeId',o.episode_id,'observedAt',o.observed_at)),'[]') into candidates
 from public.monitoring_pps_observations o where o.change is not null and (before_rows->>o.station_id is distinct from o.episode_id::text);
 n:=public.queue_monitoring_group_events('pps',md5(p_payload::text),candidates);
 return jsonb_build_object('notifications',n,'eventsCreated',n);
end $$;
revoke all on function public.ingest_monitoring_pps(jsonb,boolean) from public,anon,authenticated,service_role;

create or replace function public.monitoring_app_notification_is_current(p_notification_id uuid) returns boolean
language plpgsql stable security definer set search_path='' as $$
declare e public.app_notification_events%rowtype; t public.monitoring_towns%rowtype;
begin
 select * into e from public.app_notification_events where id=p_notification_id;
 if e.id is null or e.expires_at<=now() then return false; end if;
 select * into t from public.monitoring_towns where area=e.area;
 if t.area is null or not exists(select 1 from public.citizen_weather_push_preferences p join public.citizen_push_devices d on d.id=p.device_id where d.uid=e.recipient_uid and p.area=e.area and public.app_push_role_allowed(d.uid,d.app_role)) then return false; end if;
 if e.details->>'grouped'='true' then
 if jsonb_typeof(e.details->'members') is distinct from 'array' or jsonb_array_length(e.details->'members')=0 then return false; end if;
 -- Every counted member must still match, otherwise the stored summary could misstate risk.
 if e.kind='pps' then return not exists(select 1 from jsonb_array_elements(e.details->'members') m where not exists(
 select 1 from public.monitoring_pps_observations o where o.station_id=m->>'stationId'
 and o.episode_id::text=m->>'episodeId' and o.change is not null and o.observed_at<=now() and o.observed_at>now()-interval '30 minutes'
 and public.monitoring_distance_km(t.latitude,t.longitude,(o.shelter->>'lat')::float8,(o.shelter->>'lng')::float8)<=10)); end if;
 return not exists(select 1 from jsonb_array_elements(e.details->'members') m where not exists(
 select 1 from public.monitoring_station_observations o join public.monitoring_station_catalogue c using(station_id)
 where o.station_id=m->>'stationId' and e.kind=case c.kind when 'water' then 'monitoring_water' else 'monitoring_rainfall' end
 and o.episode_id::text=m->>'episodeId' and o.severity=m->>'severity' and o.observed_at<=now() and o.observed_at>now()-interval '30 minutes'
 and public.monitoring_distance_km(t.latitude,t.longitude,c.latitude,c.longitude)<=10));
 end if;
 if e.kind='pps' then return exists(select 1 from public.monitoring_pps_observations o where o.station_id=e.details->>'stationId' and o.episode_id::text=e.details->>'episodeId' and o.change is not null and o.observed_at<=now() and o.observed_at>now()-interval '30 minutes'
 and public.monitoring_distance_km(t.latitude,t.longitude,(o.shelter->>'lat')::float8,(o.shelter->>'lng')::float8)<=10); end if;
 return exists(select 1 from public.monitoring_station_observations o join public.monitoring_station_catalogue c using(station_id)
 where o.station_id=e.details->>'stationId' and e.kind=case c.kind when 'water' then 'monitoring_water' else 'monitoring_rainfall' end
 and o.episode_id::text=e.details->>'episodeId' and o.severity=e.severity and o.observed_at<=now() and o.observed_at>now()-interval '30 minutes'
 and public.monitoring_distance_km(t.latitude,t.longitude,c.latitude,c.longitude)<=10);
end $$;
revoke all on function public.monitoring_app_notification_is_current(uuid) from public,anon,authenticated;
grant execute on function public.monitoring_app_notification_is_current(uuid) to service_role;

create or replace function public.queue_monitoring_preference_events() returns trigger
language plpgsql security definer set search_path='' as $$
declare k text; candidates jsonb;
begin
 if TG_OP='UPDATE' and new.area is not distinct from old.area then return new; end if;
 update public.app_notification_deliveries d set cancelled=true from public.app_notification_events e
 where d.notification_id=e.id and d.device_id=new.device_id and e.kind in ('monitoring_water','monitoring_rainfall','pps') and e.area is distinct from new.area and d.delivered_at is null;
 for k in select unnest(array['water','rainfall','pps']) loop
 if k='pps' then
 select coalesce(jsonb_agg(jsonb_build_object('stationId',o.station_id,'stationName',o.shelter->>'name','lat',o.shelter->'lat','lng',o.shelter->'lng','change',o.change,'band',o.event_band,'severity',case o.event_band when 100 then 'danger' when 80 then 'warning' else null end,'episodeId',o.episode_id,'observedAt',o.observed_at)),'[]') into candidates from public.monitoring_pps_observations o where o.change is not null;
 else
 select coalesce(jsonb_agg(jsonb_build_object('stationId',c.station_id,'stationName',c.station_name,'lat',c.latitude,'lng',c.longitude,'severity',o.severity,'episodeId',o.episode_id,'observedAt',o.observed_at)),'[]') into candidates from public.monitoring_station_observations o join public.monitoring_station_catalogue c using(station_id) where c.kind=k and o.severity is not null;
 end if;
 perform public.queue_monitoring_group_events_for(k,'preference',candidates,(select uid from public.citizen_push_devices where id=new.device_id),new.area);
 end loop;
 update public.app_notification_deliveries q set cancelled=false from public.app_notification_events e,public.citizen_push_devices d
 where q.notification_id=e.id and q.device_id=new.device_id and d.id=q.device_id and e.recipient_uid=d.uid and e.area=new.area and q.cancelled and q.delivered_at is null
 and e.kind in ('monitoring_water','monitoring_rainfall','pps') and e.details->>'grouped'='true' and e.details->>'pushEligible'='true'
 and public.app_push_role_allowed(d.uid,d.app_role) and public.app_notification_device_role_matches(e.id,d.app_role) and public.monitoring_app_notification_is_current(e.id);
 return new;
end $$;
-- Legacy non-delivered station cards expire, without deleting their audit history.
update public.app_notification_events e set expires_at=least(e.expires_at,now())
 where e.kind in ('monitoring_water','monitoring_rainfall','pps') and coalesce(e.details->>'grouped','false')<>'true'
 and not exists(select 1 from public.app_notification_deliveries q where q.notification_id=e.id and q.delivered_at is not null);
notify pgrst,'reload schema';
commit;
