-- Local-only synthetic regression suite. Every fixture is rolled back.
begin;
create function pg_temp.assert_true(value boolean,label text) returns void language plpgsql as $$
begin if value is distinct from true then raise exception 'FAIL: %',label; end if; end $$;
create function pg_temp.denied(command text) returns boolean language plpgsql as $$
begin execute command; return false; exception when insufficient_privilege then return true; end $$;
insert into public.citizen_profiles(uid,profile) values ('TESTONLY-notification-citizen','{}'),('TESTONLY-notification-other','{}');
insert into public.volunteer_applications(uid,profile,status,attempt_id,document_paths) values
 ('TESTONLY-notification-volunteer','{}','approved',gen_random_uuid(),'{}'),
 ('TESTONLY-notification-pending','{}','pending',gen_random_uuid(),'{}');
insert into public.sos_reviewers(uid) values('TESTONLY-notification-admin');
select set_config('request.jwt.claims','{"sub":"TESTONLY-notification-citizen","aud":"rescuflow","iss":"https://securetoken.google.com/rescuflow","email_verified":true}',true);
set local role authenticated;
select pg_temp.assert_true(public.set_app_push_device('TESTONLY-notification-citizen','https://fcm.googleapis.com/TESTONLY-citizen',repeat('a',87),repeat('b',22),true,'citizen'),'Citizen registration');
select pg_temp.assert_true(pg_temp.denied($q$select public.set_app_push_device('TESTONLY-notification-citizen','https://fcm.googleapis.com/TESTONLY-citizen',repeat('a',87),repeat('b',22),true,'admin')$q$),'intent cannot elevate role');
select pg_temp.assert_true(pg_temp.denied('select * from public.app_notification_events'),'no direct client event read');
select pg_temp.assert_true(pg_temp.denied($q$select public.enqueue_app_notification('TESTONLY-notification-citizen','bad','chat','x','x')$q$),'no client enqueue');
select pg_temp.assert_true(pg_temp.denied($q$select public.list_app_notifications('TESTONLY-notification-other')$q$),'other UID feed denied');
reset role;
select set_config('request.jwt.claims','{"sub":"TESTONLY-notification-citizen","aud":"wrong-project","iss":"https://securetoken.google.com/rescuflow","email_verified":true}',true);
set local role authenticated;
select pg_temp.assert_true(pg_temp.denied($q$select public.list_app_notifications('TESTONLY-notification-citizen')$q$),'wrong Firebase audience denied');
reset role;
select set_config('request.jwt.claims','{"sub":"TESTONLY-notification-citizen","aud":"rescuflow","iss":"https://securetoken.google.com/rescuflow","email_verified":true}',true);
insert into public.citizen_push_devices(uid,endpoint,p256dh,auth_key,app_role) values
 ('TESTONLY-notification-volunteer','https://fcm.googleapis.com/TESTONLY-volunteer',repeat('c',87),repeat('d',22),'volunteer'),
 ('TESTONLY-notification-admin','https://fcm.googleapis.com/TESTONLY-admin',repeat('e',87),repeat('f',22),'admin'),
 ('TESTONLY-notification-pending','https://fcm.googleapis.com/TESTONLY-pending',repeat('g',87),repeat('h',22),'volunteer');
insert into public.citizen_sos_requests(reference,uid,submission_key,original,status) values
 ('d0000000-0000-4000-8000-000000000001','TESTONLY-notification-citizen',gen_random_uuid(),'{"description":"TEST ONLY private report","contact":{"phone":"PRIVATE"}}','under_review');
select pg_temp.assert_true((select count(*)=1 from public.app_notification_events where reference='d0000000-0000-4000-8000-000000000001' and kind='admin_review'),'new SOS reviewer event');
select pg_temp.assert_true(not exists(select 1 from public.app_notification_events where body like '%PRIVATE%' or body like '%private report%'),'no raw SOS in notification');
update public.citizen_sos_requests set status='approved' where reference='d0000000-0000-4000-8000-000000000001';
select pg_temp.assert_true((select count(*)=1 from public.app_notification_events where reference='d0000000-0000-4000-8000-000000000001' and kind='mission' and recipient_uid='TESTONLY-notification-volunteer'),'approved Volunteer offer');
select pg_temp.assert_true(not exists(select 1 from public.app_notification_events where recipient_uid='TESTONLY-notification-pending'),'pending Volunteer excluded');
select pg_temp.assert_true((select count(*)=1 from public.citizen_push_queue q join public.citizen_push_devices d on d.id=q.device_id where d.uid='TESTONLY-notification-citizen'),'legacy Citizen status retained once');
insert into public.sos_mission_assignments(reference,volunteer_uid,assigned_at) values('d0000000-0000-4000-8000-000000000001','TESTONLY-notification-volunteer',now());
update public.citizen_sos_requests set status='assigned' where reference='d0000000-0000-4000-8000-000000000001';
insert into public.sos_messages(id,reference,sender_uid,sender_role,client_id,body) values
 ('d0000000-0000-4000-8000-000000000002','d0000000-0000-4000-8000-000000000001','TESTONLY-notification-citizen','citizen','d0000000-0000-4000-8000-000000000003','TEST ONLY private chat');
insert into public.sos_messages(id,reference,sender_uid,sender_role,client_id,body) values
 ('d0000000-0000-4000-8000-000000000002','d0000000-0000-4000-8000-000000000001','TESTONLY-notification-citizen','citizen','d0000000-0000-4000-8000-000000000003','TEST ONLY private chat') on conflict do nothing;
select pg_temp.assert_true((select count(*)=1 from public.app_notification_events where kind='chat' and reference='d0000000-0000-4000-8000-000000000001'),'insert/retry emits once');
select pg_temp.assert_true((select recipient_uid='TESTONLY-notification-volunteer' and details->>'recipientRole'='volunteer' and details->>'messageId'='d0000000-0000-4000-8000-000000000002' and body not like '%private chat%' from public.app_notification_events where kind='chat' and reference='d0000000-0000-4000-8000-000000000001'),'safe correct incoming recipient');
insert into public.sos_messages(reference,sender_uid,sender_role,client_id,body) values
 ('d0000000-0000-4000-8000-000000000001','TESTONLY-notification-other','citizen',gen_random_uuid(),'TEST ONLY forged sender');
select pg_temp.assert_true((select count(*)=1 from public.app_notification_events where kind='chat' and reference='d0000000-0000-4000-8000-000000000001'),'wrong sender suppressed');
insert into public.sos_messages(reference,sender_uid,sender_role,client_id,body) values
 ('d0000000-0000-4000-8000-000000000001','TESTONLY-notification-volunteer','volunteer',gen_random_uuid(),'TEST ONLY reply');
select pg_temp.assert_true((select count(*)=1 from public.app_notification_events where kind='chat' and recipient_uid='TESTONLY-notification-citizen'),'Volunteer reply notifies Citizen');
update public.app_notification_events set read_at=now() where kind='chat' and recipient_uid='TESTONLY-notification-citizen';
select pg_temp.assert_true(exists(select 1 from public.app_notification_deliveries q join public.app_notification_events e on e.id=q.notification_id where e.kind='chat' and e.recipient_uid='TESTONLY-notification-citizen' and public.app_notification_push_is_current(q.id)),'feed read does not suppress other channel push');
select pg_temp.assert_true(not exists(select 1 from public.app_notification_deliveries q join public.app_notification_events e on e.id=q.notification_id join public.citizen_push_devices d on d.id=q.device_id where e.kind='chat' and d.app_role='admin'),'chat never routed into Admin installation');
-- Delivery lease / receipt dedup and flattened role contract.
create temporary table claimed as select * from public.claim_app_notification_push_batch();
select pg_temp.assert_true(exists(select 1 from claimed where kind='chat' and role='volunteer'),'claim has Volunteer route role');
select pg_temp.assert_true(not exists(select 1 from public.claim_app_notification_push_batch()),'lease blocks immediate repeat');
select pg_temp.assert_true(not exists(select 1 from claimed where kind='admin_review' or (kind='mission' and details->>'status'='approved')),'superseded status push suppressed');
update public.app_notification_deliveries set delivered_at=now() where id in(select id from claimed);
select pg_temp.assert_true(not exists(select 1 from claimed where public.app_notification_push_is_current(id)),'receipt suppresses delivered push');
-- Push expiry does not erase authorised chat history.
update public.app_notification_events set expires_at=now()-interval '1 minute' where kind='chat' and recipient_uid='TESTONLY-notification-volunteer';
select set_config('request.jwt.claims','{"sub":"TESTONLY-notification-volunteer","aud":"rescuflow","iss":"https://securetoken.google.com/rescuflow","email_verified":true}',true);
set local role authenticated;
select pg_temp.assert_true(exists(select 1 from jsonb_array_elements(public.list_app_notifications('TESTONLY-notification-volunteer')) n where n->>'kind'='chat'),'chat feed survives push TTL');
select pg_temp.assert_true(public.mark_app_notifications_read('TESTONLY-notification-volunteer',array[(select (n->>'id')::uuid from jsonb_array_elements(public.list_app_notifications('TESTONLY-notification-volunteer')) n where n->>'kind'='chat' limit 1)])=1,'own chat mark read');
select pg_temp.assert_true(public.mark_app_notifications_read('TESTONLY-notification-volunteer',array['d0000000-0000-4000-8000-000000000099'::uuid])=0,'missing/nonowned read does not change state');
reset role;
update public.volunteer_applications set status='rejected' where uid='TESTONLY-notification-volunteer';
set local role authenticated;
select pg_temp.assert_true(public.list_app_notifications('TESTONLY-notification-volunteer')='[]'::jsonb,'revoked Volunteer history denied');
reset role;
update public.volunteer_applications set status='approved' where uid='TESTONLY-notification-volunteer';
-- Exact device town filter before event-level hook becomes available.
insert into public.citizen_weather_push_preferences(device_id,area,district) select id,'Klang','Klang' from public.citizen_push_devices where uid='TESTONLY-notification-citizen';
select public.enqueue_app_notification('TESTONLY-notification-citizen','TESTONLY-area-mismatch','monitoring_water','Water warning','Nearby water level warning.',null,'Subang Jaya','warning');
select pg_temp.assert_true(not exists(select 1 from public.app_notification_deliveries d join public.app_notification_events n on n.id=d.notification_id where n.event_key='TESTONLY-area-mismatch'),'wrong town device not queued');
select pg_temp.assert_true(not public.monitoring_app_notification_is_current(gen_random_uuid()),'base monitoring fails closed');
-- Rejection uses the existing Citizen queue, never Volunteer/Admin installations.
insert into public.citizen_push_devices(uid,endpoint,p256dh,auth_key,app_role) values
 ('TESTONLY-notification-citizen','https://fcm.googleapis.com/TESTONLY-citizen-other-role',repeat('i',87),repeat('j',22),'volunteer');
insert into public.citizen_sos_requests(reference,uid,submission_key,original,status) values
 ('d0000000-0000-4000-8000-000000000004','TESTONLY-notification-citizen',gen_random_uuid(),'{"description":"TEST ONLY rejection"}','under_review');
update public.citizen_sos_requests set status='rejected' where reference='d0000000-0000-4000-8000-000000000004';
update public.citizen_sos_requests set status='rejected' where reference='d0000000-0000-4000-8000-000000000004';
select pg_temp.assert_true((select count(*)=1 from public.citizen_push_queue q join public.citizen_push_devices d on d.id=q.device_id where d.uid='TESTONLY-notification-citizen' and q.status='rejected'),'Citizen rejection queued once despite unchanged update');
select pg_temp.assert_true(not exists(select 1 from public.citizen_push_queue q join public.citizen_push_devices d on d.id=q.device_id where q.status='rejected' and d.app_role<>'citizen'),'rejection excludes other role installations');
-- Shared browser account switch removes previous account queues via FK cascade.
select set_config('request.jwt.claims','{"sub":"TESTONLY-notification-other","aud":"rescuflow","iss":"https://securetoken.google.com/rescuflow","email_verified":true}',true);
set local role authenticated;
select pg_temp.assert_true(public.set_app_push_device('TESTONLY-notification-other','https://fcm.googleapis.com/TESTONLY-citizen',repeat('a',87),repeat('b',22),true,'citizen'),'account switch registers new owner');
reset role;
select pg_temp.assert_true(not exists(select 1 from public.app_notification_deliveries q join public.citizen_push_devices d on d.id=q.device_id where d.endpoint='https://fcm.googleapis.com/TESTONLY-citizen'),'old account deliveries cascaded');
select pg_temp.assert_true(not has_function_privilege('authenticated','public.claim_app_notification_push_batch()','execute') and not has_function_privilege('anon','public.mark_app_notifications_read(text,uuid[])','execute'),'sender and feed grants');
rollback;
