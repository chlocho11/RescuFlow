begin;
-- Synthetic fixtures only; every write is rolled back.
do $$ begin
 assert not has_table_privilege('authenticated','public.sos_messages','SELECT');
 assert not has_table_privilege('authenticated','public.sos_messages','INSERT');
 assert not has_table_privilege('anon','public.sos_messages','SELECT');
 assert not has_sequence_privilege('authenticated','public.sos_messages_message_order_seq','USAGE');
 assert not has_function_privilege('authenticated','public.sos_communication_context(uuid)','EXECUTE');
 assert not has_function_privilege('anon','public.sos_conversation(uuid)','EXECUTE');
 assert not has_function_privilege('anon','public.send_sos_message(uuid,uuid,text)','EXECUTE');
end $$;
insert into public.volunteer_applications(uid,profile,status,attempt_id,document_paths) values
 ('chat-volunteer','{"fullName":"Test Volunteer","phone":"+60000000001"}','approved',gen_random_uuid(),'{}'),
 ('chat-other','{}','approved',gen_random_uuid(),'{}'),
 ('chat-pending','{}','pending',gen_random_uuid(),'{}');
insert into public.citizen_profiles(uid,profile) values ('chat-citizen','{"fullName":"Profile Citizen","phone":"+60000000002"}');
insert into public.citizen_sos_requests(reference,uid,submission_key,status,original) values
 ('70000000-0000-4000-8000-000000000001','chat-citizen',gen_random_uuid(),'assigned','{"contact":{"fullName":"Request Citizen","phone":"+60000000003"},"location":{"address":"PRIVATE"}}'),
 ('70000000-0000-4000-8000-000000000002','chat-no-contact',gen_random_uuid(),'assigned','{}');
insert into public.sos_mission_assignments(reference,volunteer_uid,assigned_at) values
 ('70000000-0000-4000-8000-000000000001','chat-volunteer',now()),
 ('70000000-0000-4000-8000-000000000002','chat-volunteer',now());
set local role authenticated;
select set_config('request.jwt.claims','{"sub":"chat-citizen","aud":"rescuflow","iss":"https://securetoken.google.com/rescuflow","email_verified":true}',true);
do $$ declare
 r uuid := '70000000-0000-4000-8000-000000000001';
 c uuid := '71000000-0000-4000-8000-000000000001';
 first_message jsonb; v jsonb; actor text;
begin
 first_message := public.send_sos_message(r,c,'  Help here  ');
 assert first_message->>'text' = 'Help here';
 assert first_message->>'senderRole' = 'citizen';
 assert public.send_sos_message(r,c,'Help here') = first_message;
 assert char_length(public.send_sos_message(r,gen_random_uuid(),repeat('界',2000))->>'text') = 2000;
 begin perform public.send_sos_message(r,gen_random_uuid(),null); raise exception 'Null body allowed'; exception when invalid_parameter_value then null; end;
 begin perform public.send_sos_message(r,c,'changed'); raise exception 'Changed retry allowed'; exception when sqlstate 'PT409' then null; end;
 begin perform public.send_sos_message(r,gen_random_uuid(),repeat('x',2001)); raise exception 'Oversize allowed'; exception when invalid_parameter_value then null; end;
 begin perform public.send_sos_message(r,gen_random_uuid(),'   '); raise exception 'Blank allowed'; exception when invalid_parameter_value then null; end;
 begin perform public.send_sos_message(r,null,'valid'); raise exception 'Missing key allowed'; exception when invalid_parameter_value then null; end;
 v := public.sos_conversation(r);
 assert v->>'actorRole' = 'citizen' and (v->>'canSend')::boolean;
 assert v->'partner'->>'phone' = '+60000000001';
 assert (select array_agg(k order by k) from jsonb_object_keys(first_message) k) = array['at','id','senderRole','text'];
 assert (select array_agg(k order by k) from jsonb_object_keys(v) k) = array['actorRole','canSend','hasOlder','messages','partner','reference','status'];
 foreach actor in array array['chat-stranger','chat-other','chat-pending'] loop
  perform set_config('request.jwt.claims',jsonb_build_object('sub',actor,'aud','rescuflow','iss','https://securetoken.google.com/rescuflow','email_verified',true)::text,true);
  begin perform public.sos_conversation(r); raise exception 'Outsider read allowed'; exception when insufficient_privilege then null; end;
  begin perform public.send_sos_message(r,c,'Help here'); raise exception 'Outsider retry allowed'; exception when insufficient_privilege then null; end;
 end loop;
 perform set_config('request.jwt.claims','{"sub":"chat-volunteer","aud":"rescuflow","iss":"https://securetoken.google.com/rescuflow","email_verified":true}',true);
 v := public.sos_conversation(r);
 assert v->>'actorRole' = 'volunteer';
 assert v->'partner' = '{"name":"Request Citizen","phone":"+60000000003"}'::jsonb;
 assert public.sos_conversation('70000000-0000-4000-8000-000000000002')->'partner' = '{"name":null,"phone":null}'::jsonb;
 assert public.send_sos_message(r,c,'On the way')->>'senderRole' = 'volunteer';
 for i in 1..101 loop perform public.send_sos_message(r,gen_random_uuid(),'Message ' || i); end loop;
 v := public.sos_conversation(r);
 assert jsonb_array_length(v->'messages') = 100 and (v->>'hasOlder')::boolean;
 assert v->'messages'->0->>'text' = 'Message 2';
 assert v->'messages'->99->>'text' = 'Message 101';
 perform public.update_sos_mission_progress(r,'en_route');
 perform public.update_sos_mission_progress(r,'assistance_in_progress');
 perform public.update_sos_mission_progress(r,'completed');
 v := public.sos_conversation(r);
 assert not (v->>'canSend')::boolean and v->'partner'->>'phone' is null;
 assert public.send_sos_message(r,c,'On the way')->>'text' = 'On the way';
 begin perform public.send_sos_message(r,gen_random_uuid(),'late'); raise exception 'Completed write allowed'; exception when sqlstate 'PT409' then null; end;
 perform set_config('request.jwt.claims','{"sub":"chat-citizen","aud":"rescuflow","iss":"https://securetoken.google.com/rescuflow","email_verified":true}',true);
 assert public.send_sos_message(r,c,'Help here') = first_message;
 assert public.sos_conversation(r)->'partner'->>'phone' is null;
 begin perform 1 from public.sos_messages; raise exception 'Direct table read allowed'; exception when insufficient_privilege then null; end;
end $$;
-- A valid-looking subject does not bypass Firebase project/verification checks.
do $$ declare claims jsonb; begin
 foreach claims in array array[
  '{"sub":"chat-citizen","aud":"wrong","iss":"https://securetoken.google.com/rescuflow","email_verified":true}'::jsonb,
  '{"sub":"chat-citizen","aud":"rescuflow","iss":"wrong","email_verified":true}'::jsonb,
  '{"aud":"rescuflow","iss":"https://securetoken.google.com/rescuflow","email_verified":true}'::jsonb
 ] loop
  perform set_config('request.jwt.claims',claims::text,true);
  begin perform public.sos_conversation('70000000-0000-4000-8000-000000000001'); raise exception 'Invalid Firebase claims allowed'; exception when insufficient_privilege then null; end;
 end loop;
end $$;
reset role;
-- Original per-request contact wins; only missing fields use the owner's profile.
insert into public.citizen_profiles(uid,profile) values ('chat-no-contact','{"fullName":"Fallback Citizen","phone":"+60000000004"}');
set local role authenticated;
select set_config('request.jwt.claims','{"sub":"chat-volunteer","aud":"rescuflow","iss":"https://securetoken.google.com/rescuflow","email_verified":true}',true);
do $$ begin
 assert public.sos_conversation('70000000-0000-4000-8000-000000000002')->'partner' = '{"name":"Fallback Citizen","phone":"+60000000004"}'::jsonb;
end $$;
select set_config('request.jwt.claims','{"sub":"chat-citizen","aud":"rescuflow","iss":"https://securetoken.google.com/rescuflow","email_verified":false}',true);
do $$ begin
 begin perform public.sos_conversation('70000000-0000-4000-8000-000000000001'); raise exception 'Unverified read allowed'; exception when insufficient_privilege then null; end;
end $$;
reset role;
update public.volunteer_applications set status='rejected' where uid='chat-volunteer';
set local role authenticated;
select set_config('request.jwt.claims','{"sub":"chat-volunteer","aud":"rescuflow","iss":"https://securetoken.google.com/rescuflow","email_verified":true}',true);
do $$ begin
 begin perform public.sos_conversation('70000000-0000-4000-8000-000000000001'); raise exception 'Revoked read allowed'; exception when insufficient_privilege then null; end;
 begin perform public.send_sos_message('70000000-0000-4000-8000-000000000001','71000000-0000-4000-8000-000000000001','On the way'); raise exception 'Revoked retry allowed'; exception when insufficient_privilege then null; end;
end $$;
select set_config('request.jwt.claims','{"sub":"chat-no-contact","aud":"rescuflow","iss":"https://securetoken.google.com/rescuflow","email_verified":true}',true);
do $$ declare v jsonb; begin
 v := public.sos_conversation('70000000-0000-4000-8000-000000000002');
 assert not (v->>'canSend')::boolean and v->'partner'->>'phone' is null;
 begin perform public.send_sos_message('70000000-0000-4000-8000-000000000002',gen_random_uuid(),'Unavailable'); raise exception 'Revoked partner write allowed'; exception when sqlstate 'PT409' then null; end;
end $$;
set local role anon;
do $$ begin
 begin perform public.sos_conversation('70000000-0000-4000-8000-000000000001'); raise exception 'Anonymous read allowed'; exception when insufficient_privilege then null; end;
 begin perform public.send_sos_message('70000000-0000-4000-8000-000000000001',gen_random_uuid(),'Anonymous'); raise exception 'Anonymous write allowed'; exception when insufficient_privilege then null; end;
end $$;
rollback;
