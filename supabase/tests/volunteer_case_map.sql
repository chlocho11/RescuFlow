-- Synthetic fixtures only; every write is rolled back.
begin;
do $$ begin
  assert to_regprocedure('public.volunteer_case_map(integer,integer)') is not null,
    'Missing volunteer_case_map RPC';
end $$;
insert into public.volunteer_applications(uid,profile,status,attempt_id,document_paths) values
 ('map-test-own','{}','approved',gen_random_uuid(),'{}'),
 ('map-test-other','{}','approved',gen_random_uuid(),'{}'),
 ('map-test-pending','{}','pending',gen_random_uuid(),'{}'),
 ('map-test-rejected','{}','rejected',gen_random_uuid(),'{}');
insert into public.citizen_sos_requests(reference,uid,submission_key,status,received_at,original)
select ('22000000-0000-0000-0000-'||lpad(n::text,12,'0'))::uuid,
 'map-test-private-citizen',gen_random_uuid(),
 (array['approved','assigned','en_route','assistance_in_progress','under_review','rejected','completed','approved','approved','approved','approved'])[n],
 '2099-01-01'::timestamptz + least(n,10) * interval '1 second',
 jsonb_build_object('emergency','Flood','people',2,'description','Private fixture',
 'location',jsonb_build_object('address','Private fixture', 'point',
 case n when 8 then '{"lat":"3","lng":101}'::jsonb
 when 9 then '{"lat":91,"lng":101}'::jsonb
 when 10 then 'null'::jsonb when 11 then '{"lat":{},"lng":[]}'::jsonb
 else '{"lat":3.141592,"lng":101.123456}'::jsonb end))
from generate_series(1,11) n;
insert into public.sos_mission_assignments(reference,volunteer_uid,assigned_at)
select reference,case when status='assigned' then 'map-test-own' else 'map-test-other' end,now()
from public.citizen_sos_requests where uid='map-test-private-citizen' and status in ('assigned','en_route','assistance_in_progress','completed');
set local role anon;
do $$ begin
 begin perform public.volunteer_case_map(); raise exception 'anon allowed';
 exception when insufficient_privilege then null; end;
end $$;
set local role authenticated;
do $$ declare actor text; begin
 foreach actor in array array['map-test-pending','map-test-rejected','map-test-missing'] loop
 perform set_config('request.jwt.claims',jsonb_build_object('sub',actor,'aud','rescuflow','iss','https://securetoken.google.com/rescuflow','email_verified',true)::text,true);
 begin perform public.volunteer_case_map(); raise exception 'ineligible actor allowed';
 exception when insufficient_privilege then null; end;
 end loop;
 perform set_config('request.jwt.claims','{"sub":"map-test-own","aud":"rescuflow","iss":"https://securetoken.google.com/rescuflow","email_verified":false}',true);
 begin perform public.volunteer_case_map(); raise exception 'unverified allowed';
 exception when insufficient_privilege then null; end;
end $$;
select set_config('request.jwt.claims','{"sub":"map-test-own","aud":"rescuflow","iss":"https://securetoken.google.com/rescuflow","email_verified":true}',true);
do $$ declare result jsonb; item jsonb; fixture jsonb; begin
 result:=public.volunteer_case_map();
 select jsonb_agg(value order by ordinality) into fixture from jsonb_array_elements(result->'records') with ordinality
 where value->>'reference' like '22000000-0000-0000-0000-%';
 assert jsonb_array_length(fixture)=8, 'all and only live fixture cases';
 assert fixture->1->>'reference'='22000000-0000-0000-0000-000000000010' and fixture->2->>'reference'='22000000-0000-0000-0000-000000000011', 'reference breaks timestamp ties';
 assert fixture->0->>'reference'='22000000-0000-0000-0000-000000000002', 'own first';
 assert fixture->0->'position'='{"lat":3.141592,"lng":101.123456}'::jsonb, 'own exact';
 assert fixture->0->>'isOwnAssignment'='true' and fixture->0->>'approximate'='false';
 for item in select value from jsonb_array_elements(fixture) loop
 assert (select count(*) from jsonb_object_keys(item))=8, 'allowlist keys';
 assert item ?& array['reference','receivedAt','status','emergency','people','position','isOwnAssignment','approximate'] , 'expected keys';
 assert item::text not like '%Private%' and item::text not like '%map-test-%';
 if item->>'reference' <> '22000000-0000-0000-0000-000000000002' then
 assert item->>'approximate'='true' and item->>'isOwnAssignment'='false';
 if right(item->>'reference',2)::int < 8 then
 assert item->'position'='{"lat":3.14,"lng":101.12}'::jsonb, 'coarse other';
 else assert item->'position'='null'::jsonb, 'bad geometry null'; end if;
 end if;
 end loop;
 assert jsonb_array_length(public.volunteer_case_map(1,0)->'records')=1;
 assert public.volunteer_case_map(1,0)->'records'->0 = result->'records'->0;
 assert public.volunteer_case_map(1,1)->'records'->0 = result->'records'->1;
 assert public.volunteer_case_map(1,1)->'total'=result->'total';
 assert public.volunteer_case_map(200,100000)->'records'='[]'::jsonb;
 begin perform public.volunteer_case_map(0,0); raise exception 'zero limit'; exception when invalid_parameter_value then null; end;
 begin perform public.volunteer_case_map(201,0); raise exception 'large limit'; exception when invalid_parameter_value then null; end;
 begin perform public.volunteer_case_map(1,-1); raise exception 'negative offset'; exception when invalid_parameter_value then null; end;
 begin perform public.volunteer_case_map(1,100001); raise exception 'large offset'; exception when invalid_parameter_value then null; end;
 begin perform public.volunteer_case_map(null,0); raise exception 'null limit'; exception when invalid_parameter_value then null; end;
end $$;
reset role;
do $$ begin
 assert not has_function_privilege('anon','public.volunteer_case_map(integer,integer)','execute');
 assert not has_function_privilege('service_role','public.volunteer_case_map(integer,integer)','execute');
 assert has_function_privilege('authenticated','public.volunteer_case_map(integer,integer)','execute');
end $$;
update public.sos_mission_assignments set volunteer_uid='map-test-own'
where reference in ('22000000-0000-0000-0000-000000000003','22000000-0000-0000-0000-000000000004');
update public.citizen_sos_requests set original=original #- '{location,point}'
where reference='22000000-0000-0000-0000-000000000008';
set local role authenticated;
do $$ declare item jsonb; count_own integer:=0; begin
 for item in select value from jsonb_array_elements(public.volunteer_case_map()->'records') loop
 if item->>'reference' like '22000000-0000-0000-0000-%' then
 if item->>'isOwnAssignment'='true' then
 count_own:=count_own+1;
 assert item->'position'='{"lat":3.141592,"lng":101.123456}'::jsonb;
 assert item->>'approximate'='false';
 elsif item->>'reference'='22000000-0000-0000-0000-000000000008' then
 assert item->'position'='null'::jsonb, 'missing point retained';
 end if;
 end if;
 end loop;
 assert count_own=3, 'all ongoing own statuses exact';
end $$;
reset role;
update public.volunteer_applications set status='rejected' where uid='map-test-own';
set local role authenticated;
do $$ begin
 begin perform public.volunteer_case_map(); raise exception 'revoked approval allowed';
 exception when insufficient_privilege then null; end;
end $$;
rollback;
