begin;
-- USJ F2 has a verified history key but no supplied external gauge ID.
create or replace function public.validate_monitoring_payload(p_kind text,p jsonb) returns void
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
 or (p_kind='water' and jsonb_typeof(row->'gaugeId') is distinct from 'string' and not coalesce(row->>'historyKey'='27877' and row->'gaugeId'='null'::jsonb,false)) then raise exception 'Invalid station identity.' using errcode='22023'; end if;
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
-- One trusted risk engine; all inputs are public-safe published monitoring facts.
create table public.local_risk_coverage (
 area text not null references public.monitoring_towns(area),
 station_id text not null references public.monitoring_station_catalogue(station_id),
 representative boolean not null default false, primary key(area,station_id)
);
alter table public.local_risk_coverage enable row level security;
revoke all on public.local_risk_coverage from public,anon,authenticated,service_role;
insert into public.monitoring_station_catalogue values('jps-27877','water','Sg. Klang di USJ 1 (F2)',3.050118,101.608569) on conflict(station_id) do nothing;
insert into public.local_risk_coverage values
 ('Subang Jaya','jps-rain-SEL-USJ1',false),('Subang Jaya','jps-rain-SEL-27877',false),
 ('Subang Jaya','jps-rain-SEL-27395',false),('Subang Jaya','jps-27877',true);
create table public.local_flood_risk_state(area text primary key,result jsonb not null,episode_id uuid not null,updated_at timestamptz not null default now());
create table public.local_risk_push_state(recipient_uid text not null,area text not null,last_level text not null,last_pushed_at timestamptz,primary key(recipient_uid,area));
alter table public.local_flood_risk_state enable row level security;
alter table public.local_risk_push_state enable row level security;
revoke all on public.local_flood_risk_state,public.local_risk_push_state from public,anon,authenticated,service_role;

create function public.compute_local_flood_risk(p_area text) returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare t public.monitoring_towns%rowtype; rows jsonb; x jsonb; rain jsonb; water jsonb; relevant jsonb:='[]'; ids jsonb:='[]';
 nr int:=0; nw int:=0; er int:=0; ew int:=0; rain_max float8; water_max int:=0; lev text:='unavailable'; reason text:='insufficient_evidence';
 w public.weather_forecasts%rowtype; warn jsonb; warning_level int:=0; warning_until timestamptz; warning_at timestamptz;
 expiry timestamptz; observed timestamptz; distance float8; fp text;
begin
 select * into t from public.monitoring_towns where area=p_area;
 if t.area is null or not exists(select 1 from public.local_risk_coverage where area=p_area) then
 return jsonb_build_object('area',p_area,'level','unavailable','ruleVersion','local-risk-v1','inputFingerprint',md5(coalesce(p_area,'')),
 'triggerGaugeIds','[]'::jsonb,'reasonCode','coverage_unavailable','observedAt',null,'validUntil',null,'originKind','townCentre','distanceKm',null,
 'coverage',jsonb_build_object('rainfall',false,'water',false),'rainfall',null,'water',null); end if;
 select count(*) filter(where c.kind='rainfall'),count(*) filter(where c.kind='water') into er,ew
 from public.local_risk_coverage m join public.monitoring_station_catalogue c using(station_id) where m.area=p_area;
 select coalesce(jsonb_agg(jsonb_build_object('stationId',o.station_id,'kind',c.kind,'value',o.value,'observedAt',o.observed_at,
 'validUntil',o.observed_at+interval '30 minutes','distanceKm',public.monitoring_distance_km(t.latitude,t.longitude,c.latitude,c.longitude),'representative',m.representative,
 'severity',case when c.kind='rainfall' then case when o.value>30 then 2 when o.value>=11 then 1 else 0 end
 else case when o.value>=(o.thresholds->>'dangerM')::float8 then 2 when o.value>=(o.thresholds->>'warningM')::float8 then 1 when o.value>=(o.thresholds->>'alertM')::float8 then -1 else 0 end end)
 order by o.station_id),'[]'::jsonb) into rows
 from public.local_risk_coverage m join public.monitoring_station_catalogue c using(station_id) join public.monitoring_station_observations o using(station_id)
 where m.area=p_area and o.observed_at<=now() and o.observed_at>now()-interval '30 minutes'
 and o.value>'-Infinity'::float8 and o.value<'Infinity'::float8
 and ((c.kind='rainfall' and o.value>=0) or (c.kind='water' and o.thresholds is not null
 and (o.thresholds->>'alertM')::float8<(o.thresholds->>'warningM')::float8 and (o.thresholds->>'warningM')::float8<(o.thresholds->>'dangerM')::float8));
 for x in select value from jsonb_array_elements(rows) loop
 if x->>'kind'='rainfall' then nr:=nr+1; if rain is null or (x->>'value')::float8>rain_max then rain:=x;rain_max:=(x->>'value')::float8;end if;
 else nw:=nw+1;water_max:=greatest(water_max,(x->>'severity')::int);if water is null or (x->>'representative')::boolean then water:=x;end if;end if;
 end loop;
 select * into w from public.weather_forecasts where district_id='Ds057';
 if w.warnings_fetched_at<=now() and w.warnings_fetched_at>now()-interval '30 minutes' and jsonb_typeof(w.selangor_warnings)='array' then
 for warn in select value from jsonb_array_elements(w.selangor_warnings) loop
 begin
 if (warn->'districts') ? public.citizen_weather_district(p_area) and (warn->>'validFrom')::timestamptz<=now() and (warn->>'validTo')::timestamptz>now()
 and (warn->>'issuedAt')::timestamptz<=now() and (warn->>'validFrom')::timestamptz<(warn->>'validTo')::timestamptz then
 if coalesce(warn->>'title','')~*'(flood warning|amaran banjir)' then warning_level:=2;
 elsif coalesce(warn->>'title','')~*'(thunderstorm|heavy rain|continuous rain|hujan lebat|hujan berterusan|ribut petir)' and coalesce(warn->>'title','')~*'(warning|amaran)' then warning_level:=greatest(warning_level,1);else continue;end if;
 warning_until:=least(coalesce(warning_until,'infinity'),(warn->>'validTo')::timestamptz,w.warnings_fetched_at+interval '30 minutes');warning_at:=w.warnings_fetched_at;
 end if; exception when invalid_datetime_format or datetime_field_overflow then continue;end;
 end loop;end if;
 if water_max=2 then lev:='high';reason:='river_danger';
 elsif rain_max>30 and water_max>=1 then lev:='high';reason:='rain_and_river';
 elsif warning_level=2 then lev:='high';reason:='flood_warning';
 elsif water_max=1 then lev:='moderate';reason:='river_warning';
 elsif rain_max>=11 then lev:='moderate';reason:='heavy_rainfall';
 elsif warning_level=1 then lev:='moderate';reason:='weather_warning';
 elsif er>0 and ew>0 and nr=er and nw=ew and not exists(select 1 from jsonb_array_elements(rows) a where (a->>'severity')::int<>0) then lev:='low';reason:='below_thresholds'; end if;
 if reason='river_danger' then select coalesce(jsonb_agg(a),'[]') into relevant from jsonb_array_elements(rows) a where a->>'kind'='water' and (a->>'severity')::int=2;
 elsif reason='rain_and_river' then select coalesce(jsonb_agg(a),'[]') into relevant from jsonb_array_elements(rows) a where (a->>'kind'='rainfall' and (a->>'severity')::int=2) or (a->>'kind'='water' and (a->>'severity')::int>=1);
 elsif reason='river_warning' then select coalesce(jsonb_agg(a),'[]') into relevant from jsonb_array_elements(rows) a where a->>'kind'='water' and (a->>'severity')::int=1;
 elsif reason='heavy_rainfall' then select coalesce(jsonb_agg(a),'[]') into relevant from jsonb_array_elements(rows) a where a->>'kind'='rainfall' and (a->>'severity')::int>=1;
 elsif lev='low' then relevant:=rows; end if;
 if jsonb_array_length(relevant)>0 then select jsonb_agg(a->>'stationId' order by (a->>'severity')::int desc,(a->>'distanceKm')::float8,a->>'stationId'),min((a->>'validUntil')::timestamptz),min((a->>'observedAt')::timestamptz),(array_agg((a->>'distanceKm')::float8 order by (a->>'severity')::int desc,(a->>'distanceKm')::float8,a->>'stationId'))[1]
 into ids,expiry,observed,distance from jsonb_array_elements(relevant) a;
 elsif warning_level>0 and lev<>'unavailable' then expiry:=warning_until;observed:=warning_at;end if;
 if lev in ('low','unavailable') then distance:=null;end if;
 fp:=md5(jsonb_build_array('local-risk-v1',p_area,lev,reason,rows,warning_level,warning_until)::text);
 return jsonb_build_object('area',p_area,'level',lev,'ruleVersion','local-risk-v1','inputFingerprint',fp,'triggerGaugeIds',ids,'reasonCode',reason,
 'observedAt',observed,'validUntil',expiry,'originKind','townCentre','distanceKm',distance,
 'coverage',jsonb_build_object('rainfall',er>0 and nr=er,'water',ew>0 and nw=ew),
 'rainfall',case when rain is null then null else jsonb_build_object('stationId',rain->>'stationId','value',rain->'value','observedAt',rain->>'observedAt') end,
 'water',case when water is null then null else jsonb_build_object('stationId',water->>'stationId','value',water->'value','observedAt',water->>'observedAt') end);
end $$;
revoke all on function public.compute_local_flood_risk(text) from public,anon,authenticated,service_role;
create function public.get_local_flood_risk(p_area text) returns jsonb language sql stable security definer set search_path='' as $$
 select public.compute_local_flood_risk(left(coalesce(p_area,''),100)) $$;
revoke all on function public.get_local_flood_risk(text) from public;
grant execute on function public.get_local_flood_risk(text) to anon,authenticated,service_role;

alter table public.app_notification_events drop constraint app_notification_events_kind_check;
alter table public.app_notification_events add constraint app_notification_events_kind_check check(kind in ('chat','mission','admin_review','monitoring_water','monitoring_rainfall','pps','flood_risk','rain_forecast'));

create function public.local_forecast_cache_usable(f jsonb) returns boolean language plpgsql stable set search_path='' as $$
begin
 if jsonb_typeof(f) is distinct from 'object' or jsonb_typeof(f->'fetchedAt') is distinct from 'number' or jsonb_typeof(f->'rainAdvisories') is distinct from 'array' then return false;end if;
 if jsonb_array_length(f->'rainAdvisories')>100 then return false;end if;
 return (f->>'fetchedAt')::numeric<=extract(epoch from now())*1000 and (f->>'fetchedAt')::numeric>extract(epoch from now()-interval '15 minutes')*1000;
end $$;
revoke all on function public.local_forecast_cache_usable(jsonb) from public,anon,authenticated,service_role;
create function public.local_rain_advisory_usable(a jsonb) returns boolean language plpgsql stable set search_path='' as $$
begin
 if jsonb_typeof(a) is distinct from 'object' or a->>'active' is distinct from 'true' or jsonb_typeof(a->'probability') is distinct from 'number' or jsonb_typeof(a->'start') is distinct from 'number' or jsonb_typeof(a->'end') is distinct from 'number' or jsonb_typeof(a->'id') is distinct from 'string' then return false;end if;
 return char_length(a->>'id') between 1 and 100 and (a->>'probability')::numeric between 80 and 100
 and (a->>'start')::numeric>extract(epoch from now()-interval '26 hours')*1000
 and (a->>'start')::numeric<extract(epoch from now()+interval '2 hours')*1000
 and (a->>'end')::numeric>extract(epoch from now())*1000
 and (a->>'end')::numeric<=extract(epoch from now()+interval '26 hours')*1000
 and (a->>'start')::numeric<(a->>'end')::numeric;
end $$;
revoke all on function public.local_rain_advisory_usable(jsonb) from public,anon,authenticated,service_role;

create function public.local_weather_event_current(p_id uuid) returns boolean language plpgsql stable security definer set search_path='' as $$
declare e public.app_notification_events%rowtype;r jsonb;f jsonb;a jsonb;begin
 select * into e from public.app_notification_events where id=p_id;
 if e.id is null or e.expires_at<=now() then return false;end if;
 if e.kind='flood_risk' then
 r:=public.compute_local_flood_risk(e.area);
 return r->>'level'=e.details->>'level' and r->>'inputFingerprint'=e.details->>'inputFingerprint' and r->>'level' in ('high','moderate');
 elsif e.kind='rain_forecast' then
 select forecast into f from public.location_forecast_cache where area=e.area;
 if not public.local_forecast_cache_usable(f) then return false;end if;
 for a in select value from jsonb_array_elements(f->'rainAdvisories') loop
 if public.local_rain_advisory_usable(a) and a->>'id'=e.details->>'periodId' then return true;end if;end loop;
 return false;
 end if;return false;end $$;
revoke all on function public.local_weather_event_current(uuid) from public,anon,authenticated,service_role;
alter function public.app_notification_recipient_allowed(uuid,text) rename to app_notification_recipient_allowed_before_local_risk;
revoke all on function public.app_notification_recipient_allowed_before_local_risk(uuid,text) from public,anon,authenticated,service_role;
create function public.app_notification_recipient_allowed(p_notification_id uuid,p_uid text) returns boolean language plpgsql stable security definer set search_path='' as $$
declare e public.app_notification_events%rowtype;begin
 select * into e from public.app_notification_events where id=p_notification_id and recipient_uid=p_uid;
 if e.kind in ('flood_risk','rain_forecast') then return public.local_weather_event_current(e.id) and exists(select 1 from public.citizen_weather_push_preferences p join public.citizen_push_devices d on d.id=p.device_id where d.uid=p_uid and p.area=e.area and public.app_push_role_allowed(d.uid,d.app_role));end if;
 return public.app_notification_recipient_allowed_before_local_risk(p_notification_id,p_uid);end $$;
revoke all on function public.app_notification_recipient_allowed(uuid,text) from public,anon,authenticated;
alter function public.app_notification_device_role_matches(uuid,text) rename to app_notification_device_role_matches_before_local_risk;
revoke all on function public.app_notification_device_role_matches_before_local_risk(uuid,text) from public,anon,authenticated,service_role;
create function public.app_notification_device_role_matches(p_notification_id uuid,p_role text) returns boolean language sql stable security definer set search_path='' as $$
 select case when e.kind in ('flood_risk','rain_forecast') then p_role in ('citizen','volunteer','admin') else public.app_notification_device_role_matches_before_local_risk(p_notification_id,p_role) end from public.app_notification_events e where e.id=p_notification_id $$;
revoke all on function public.app_notification_device_role_matches(uuid,text) from public,anon,authenticated;

create function public.guard_local_weather_delivery() returns trigger language plpgsql security definer set search_path='' as $$
declare e public.app_notification_events%rowtype;d public.citizen_push_devices%rowtype;begin
 select * into e from public.app_notification_events where id=new.notification_id;
 if e.kind not in ('flood_risk','rain_forecast') then return new;end if;
 select * into d from public.citizen_push_devices where id=new.device_id;
 if e.details->>'pushEligible'='false' or d.uid is distinct from e.recipient_uid or not public.app_push_role_allowed(d.uid,d.app_role) or not exists(select 1 from public.citizen_weather_push_preferences p where p.device_id=d.id and p.area=e.area) then return null;end if;return new;end $$;
revoke all on function public.guard_local_weather_delivery() from public,anon,authenticated,service_role;
create trigger local_weather_delivery_guard before insert on public.app_notification_deliveries for each row execute function public.guard_local_weather_delivery();
alter function public.app_notification_push_is_current(bigint) rename to app_notification_push_is_current_before_local_risk;
revoke all on function public.app_notification_push_is_current_before_local_risk(bigint) from public,anon,authenticated,service_role;
create function public.app_notification_push_is_current(p_id bigint) returns boolean language plpgsql stable security definer set search_path='' as $$
declare e public.app_notification_events%rowtype;d public.citizen_push_devices%rowtype;q public.app_notification_deliveries%rowtype;begin
 select * into q from public.app_notification_deliveries where id=p_id;
 select * into e from public.app_notification_events where id=q.notification_id;
 if e.kind not in ('flood_risk','rain_forecast') then return public.app_notification_push_is_current_before_local_risk(p_id);end if;
 select * into d from public.citizen_push_devices where id=q.device_id;
 return q.delivered_at is null and not q.cancelled and e.details->>'pushEligible'='true' and public.app_notification_recipient_allowed(e.id,d.uid)
 and public.app_push_role_allowed(d.uid,d.app_role) and exists(select 1 from public.citizen_weather_push_preferences p where p.device_id=d.id and p.area=e.area);
end $$;
revoke all on function public.app_notification_push_is_current(bigint) from public,anon,authenticated;
grant execute on function public.app_notification_push_is_current(bigint) to service_role;

create function public.app_notification_push_payload_is_current(p_id bigint,p_details jsonb,p_expires_at timestamptz) returns boolean language sql stable security definer set search_path='' as $$
 select coalesce(public.app_notification_push_is_current(p_id) and e.kind in ('flood_risk','rain_forecast') and e.details=p_details and e.expires_at=p_expires_at,false)
 from public.app_notification_deliveries q join public.app_notification_events e on e.id=q.notification_id where q.id=p_id
 $$;
revoke all on function public.app_notification_push_payload_is_current(bigint,jsonb,timestamptz) from public,anon,authenticated;
grant execute on function public.app_notification_push_payload_is_current(bigint,jsonb,timestamptz) to service_role;

create function public.refresh_local_flood_risk(p_area text) returns void language plpgsql security definer set search_path='' as $$
declare r jsonb;old public.local_flood_risk_state%rowtype;ep uuid;recipient record;s public.local_risk_push_state%rowtype;push_ok boolean;sev text;eid uuid;d jsonb;body text;begin
 perform pg_advisory_xact_lock(hashtextextended('local-risk:'||p_area,0));
 r:=public.compute_local_flood_risk(p_area);select * into old from public.local_flood_risk_state where area=p_area;
 ep:=case when old.area is null or old.result->>'level' is distinct from r->>'level' or (old.result->>'validUntil')::timestamptz<=now() then gen_random_uuid() else old.episode_id end;
 insert into public.local_flood_risk_state(area,result,episode_id) values(p_area,r,ep) on conflict(area) do update set result=excluded.result,episode_id=excluded.episode_id,updated_at=now();
 -- Keep an unsent episode's facts current without creating a duplicate notification.
 update public.app_notification_events e set details=e.details||r,body=case r->>'level' when 'high' then 'High' else 'Moderate' end||' flood risk detected near '||p_area||case when r->>'distanceKm' is null then '' else ' · '||round((r->>'distanceKm')::numeric,1)::text||' km from town centre' end,expires_at=(r->>'validUntil')::timestamptz where e.kind='flood_risk' and e.area=p_area and e.details->>'riskEpisode'=ep::text and r->>'level' in ('high','moderate') and e.read_at is null and not exists(select 1 from public.app_notification_deliveries q where q.notification_id=e.id and q.delivered_at is not null);
 if r->>'level' not in ('high','moderate') then return;end if;
 sev:=case r->>'level' when 'high' then 'danger' else 'warning' end;
 for recipient in select distinct d.uid from public.citizen_push_devices d join public.citizen_weather_push_preferences p on p.device_id=d.id where p.area=p_area and public.app_push_role_allowed(d.uid,d.app_role) loop
 if exists(select 1 from public.app_notification_events where recipient_uid=recipient.uid and event_key='risk:'||p_area||':'||ep::text) then continue;end if;
 select * into s from public.local_risk_push_state where recipient_uid=recipient.uid and area=p_area;
 push_ok:=(s.recipient_uid is null or old.area is null or (old.result->>'validUntil')::timestamptz<=now() or case r->>'level' when 'high' then 2 else 1 end > case old.result->>'level' when 'high' then 2 when 'moderate' then 1 else 0 end) and (r->>'level'='high' or s.last_pushed_at is null or s.last_pushed_at<=now()-interval '60 minutes');
 d:=r||jsonb_build_object('riskEpisode',ep,'pushEligible',push_ok);
 body:=case r->>'level' when 'high' then 'High' else 'Moderate' end||' flood risk detected near '||p_area||case when r->>'distanceKm' is null then '' else ' · '||round((r->>'distanceKm')::numeric,1)::text||' km from town centre' end;
 eid:=public.enqueue_app_notification(recipient.uid,'risk:'||p_area||':'||ep::text,'flood_risk',case r->>'level' when 'high' then 'High flood risk' else 'Moderate flood risk' end,body,null,p_area,sev,d,(r->>'validUntil')::timestamptz);
 if eid is not null and push_ok then insert into public.local_risk_push_state values(recipient.uid,p_area,r->>'level',now()) on conflict(recipient_uid,area) do update set last_level=excluded.last_level,last_pushed_at=excluded.last_pushed_at;end if;
 end loop;end $$;
revoke all on function public.refresh_local_flood_risk(text) from public,anon,authenticated,service_role;

-- Suppress covered area's old per-type station pushes, retaining their feed history.
alter function public.queue_monitoring_group_events_for(text,text,jsonb,text,text) rename to queue_monitoring_group_events_for_before_local_risk;
revoke all on function public.queue_monitoring_group_events_for_before_local_risk(text,text,jsonb,text,text) from public,anon,authenticated,service_role;
create function public.queue_monitoring_group_events_for(p_kind text,p_batch text,p_candidates jsonb,p_uid text,p_area text) returns integer language plpgsql security definer set search_path='' as $$
declare n int;begin
 n:=public.queue_monitoring_group_events_for_before_local_risk(p_kind,p_batch,p_candidates,p_uid,p_area);
 if p_kind in ('water','rainfall') then
 update public.app_notification_deliveries q set cancelled=true from public.app_notification_events e where e.id=q.notification_id and e.kind in ('monitoring_water','monitoring_rainfall') and q.delivered_at is null and exists(select 1 from public.local_risk_coverage c where c.area=e.area);
 update public.app_notification_events e set details=e.details||'{"pushEligible":false}'::jsonb where e.kind in ('monitoring_water','monitoring_rainfall') and exists(select 1 from public.local_risk_coverage c where c.area=e.area);
 end if;return n;end $$;
revoke all on function public.queue_monitoring_group_events_for(text,text,jsonb,text,text) from public,anon,authenticated,service_role;
alter function public.ingest_monitoring_snapshot(text,jsonb) rename to ingest_monitoring_snapshot_before_local_risk;
revoke all on function public.ingest_monitoring_snapshot_before_local_risk(text,jsonb) from public,anon,authenticated,service_role;
create function public.ingest_monitoring_snapshot(p_snapshot_id text,p_readings jsonb) returns jsonb language plpgsql security definer set search_path='' as $$
declare r jsonb;a text;begin r:=public.ingest_monitoring_snapshot_before_local_risk(p_snapshot_id,p_readings);for a in select distinct area from public.local_risk_coverage loop perform public.refresh_local_flood_risk(a);end loop;return r;end $$;
revoke all on function public.ingest_monitoring_snapshot(text,jsonb) from public,anon,authenticated;
grant execute on function public.ingest_monitoring_snapshot(text,jsonb) to service_role;

create function public.queue_rain_forecast_events(p_area text) returns void language plpgsql security definer set search_path='' as $$
declare f jsonb;a jsonb;r record;eid uuid;start_at timestamptz;end_at timestamptz;expiry timestamptz;v_body text;key text;begin
 select forecast into f from public.location_forecast_cache where area=p_area;
 if not public.local_forecast_cache_usable(f) then return;end if;
 for a in select value from jsonb_array_elements(coalesce(f->'rainAdvisories','[]')) loop
 if not public.local_rain_advisory_usable(a) then continue;end if;
 start_at:=to_timestamp((a->>'start')::float8/1000);end_at:=to_timestamp((a->>'end')::float8/1000);
 if end_at<=now() or start_at>=now()+interval '2 hours' or start_at>=end_at then continue;end if;
 expiry:=least(end_at,to_timestamp((f->>'fetchedAt')::float8/1000)+interval '15 minutes');
 key:='rain-forecast:'||p_area||':'||(a->>'id');
 v_body:=p_area||' · Up to '||(a->>'probability')||'% chance of rain, '||to_char(start_at at time zone 'Asia/Kuala_Lumpur','HH12:MI am')||'–'||to_char(end_at at time zone 'Asia/Kuala_Lumpur','HH12:MI am')||' MYT';
 for r in select distinct d.uid from public.citizen_push_devices d join public.citizen_weather_push_preferences p on p.device_id=d.id where p.area=p_area and public.app_push_role_allowed(d.uid,d.app_role) loop
 if exists(select 1 from public.app_notification_events where recipient_uid=r.uid and event_key=key) then
 update public.app_notification_events set body=v_body,expires_at=expiry,details=details||jsonb_build_object('probability',a->'probability','startAt',start_at,'endAt',end_at) where recipient_uid=r.uid and event_key=key and read_at is null and not exists(select 1 from public.app_notification_deliveries q where q.notification_id=public.app_notification_events.id and q.delivered_at is not null);
 else eid:=public.enqueue_app_notification(r.uid,key,'rain_forecast','High chance of rain',v_body,null,p_area,'warning',jsonb_build_object('pushEligible',true,'periodId',a->>'id','probability',a->'probability','startAt',start_at,'endAt',end_at),expiry);end if;
 end loop;end loop;end $$;
revoke all on function public.queue_rain_forecast_events(text) from public,anon,authenticated,service_role;
create function public.refresh_local_weather_cache() returns trigger language plpgsql security definer set search_path='' as $$
declare a text;begin
 if TG_TABLE_NAME='location_forecast_cache' then perform public.queue_rain_forecast_events(new.area);
 else for a in select distinct area from public.local_risk_coverage loop perform public.refresh_local_flood_risk(a);end loop;end if;return new;end $$;
revoke all on function public.refresh_local_weather_cache() from public,anon,authenticated,service_role;
create trigger local_risk_warning_refresh after insert or update of selangor_warnings,warnings_fetched_at on public.weather_forecasts for each row execute function public.refresh_local_weather_cache();
create trigger local_rain_forecast_refresh after insert or update of forecast on public.location_forecast_cache for each row execute function public.refresh_local_weather_cache();
create function public.refresh_local_weather_preference() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if TG_OP='UPDATE' and new.area is not distinct from old.area then return new;end if;
 if exists(select 1 from public.local_risk_coverage where area=new.area) then perform public.refresh_local_flood_risk(new.area);end if;
 perform public.queue_rain_forecast_events(new.area);
 insert into public.app_notification_deliveries(notification_id,device_id)
 select e.id,new.device_id from public.app_notification_events e join public.citizen_push_devices d on d.id=new.device_id
 where e.recipient_uid=d.uid and e.area=new.area and e.kind in ('flood_risk','rain_forecast') and e.details->>'pushEligible'='true'
 and public.local_weather_event_current(e.id) and public.app_push_role_allowed(d.uid,d.app_role) and public.app_notification_device_role_matches(e.id,d.app_role)
 on conflict(notification_id,device_id) do update set cancelled=false where public.app_notification_deliveries.delivered_at is null and public.app_notification_deliveries.attempts<5;
 update public.app_notification_deliveries q set cancelled=true from public.app_notification_events e where q.notification_id=e.id and q.device_id=new.device_id and e.kind in ('flood_risk','rain_forecast') and e.area is distinct from new.area and q.delivered_at is null;
 return new;end $$;
revoke all on function public.refresh_local_weather_preference() from public,anon,authenticated,service_role;
create trigger local_weather_preference_refresh after insert or update of area on public.citizen_weather_push_preferences for each row execute function public.refresh_local_weather_preference();
notify pgrst,'reload schema';
commit;
