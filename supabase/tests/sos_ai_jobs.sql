begin;
-- TEST ONLY synthetic fixtures; rollback leaves no reports or analysis behind.
insert into public.citizen_sos_requests(reference,uid,submission_key,original) values
 ('a1000000-0000-4000-8000-000000000001','ai-test-citizen',gen_random_uuid(),'{"description":"TEST ONLY two adults need evacuation","people":2,"extraHelp":[],"emergency":"Evacuation help","location":{"point":{"lat":3.1,"lng":101.6}}}'),
 ('a1000000-0000-4000-8000-000000000002','ai-test-citizen',gen_random_uuid(),'{"description":"ordinary local report"}');
do $$ declare j jsonb; k jsonb; a uuid; r uuid := 'a1000000-0000-4000-8000-000000000001'; result jsonb;
begin
 assert public.sos_ai_evidence_stale(jsonb_build_object('items',jsonb_build_array(jsonb_build_object('kind','forecast','fetched_at',now()-interval '16 minutes')))), 'expired forecast';
 assert public.sos_ai_evidence_stale(jsonb_build_object('items',jsonb_build_array(jsonb_build_object('kind','warning','fetched_at',now()-interval '31 minutes')))), 'expired warning cache';
 assert public.sos_ai_evidence_stale('{"items":[{"kind":"forecast"}]}'), 'missing forecast fetch time';
 assert public.sos_ai_evidence_stale(jsonb_build_object('items',jsonb_build_array(jsonb_build_object('kind','rainfall','historical',true,'observed_at',now(),'fetched_at',now())))), 'historical never current';
 assert public.sos_ai_evidence_stale(jsonb_build_object('items',jsonb_build_array(jsonb_build_object('kind','rainfall','observed_at',now()+interval '3 minutes','fetched_at',now())))), 'future observation';
 assert not public.sos_ai_evidence_stale(jsonb_build_object('items',jsonb_build_array(jsonb_build_object('kind','forecast','fetched_at',now(),'valid_until',now()+interval '1 hour')))), 'fresh forecast';
 assert (select count(*) from public.sos_ai_jobs where reference=r)=0, 'no automatic jobs';
 begin perform public.enqueue_sos_ai('a1000000-0000-4000-8000-000000000002','{"items":[],"limitations":[]}'); raise exception 'Non synthetic enqueue allowed'; exception when invalid_parameter_value then null; end;
 a := public.enqueue_sos_ai(r,'{"items":[],"limitations":["No monitoring evidence available"]}');
 assert public.enqueue_sos_ai(r,'{"items":[],"limitations":[]}') = a, 'enqueue idempotency';
 update public.sos_ai_jobs set prompt_version='sos-v1' where id=a; -- queued before the local upgrade
 j := public.claim_sos_ai_job(array[r]);
 assert j->>'prompt_version'='sos-v2', 'queued legacy input uses the new prompt on claim';
 assert (j->>'attempts')::int=1 and j->>'input_version'='1';
 assert j->'report'->>'description'='TEST ONLY two adults need evacuation';
 assert not (j->'report' ? 'location') and not (j->'report' ? 'contact');
 assert public.claim_sos_ai_job(array[r]) is null, 'active lease excludes another worker';
 begin perform public.finish_sos_ai_job(a,gen_random_uuid(),'{}'); raise exception 'Foreign lease accepted'; exception when sqlstate 'PT409' then null; end;
 perform public.fail_sos_ai_job(a,(j->>'lease_token')::uuid,'provider_unavailable',true);
 j := public.claim_sos_ai_job(array[r]);
 assert (j->>'attempts')::int=2;
 perform public.fail_sos_ai_job(a,(j->>'lease_token')::uuid,'provider_unavailable',true);
 assert public.claim_sos_ai_job(array[r]) is null;
 assert (select state='failed' and attempts=2 from public.sos_ai_jobs where id=a);
 update public.citizen_sos_requests set original=original || '{"people":3}' where reference=r;
 a := public.enqueue_sos_ai(r,'{"items":[],"limitations":[]}'); j := public.claim_sos_ai_job(array[r]);
 assert j->>'input_version'='2';
 result := jsonb_build_object('assessment',jsonb_build_object('summary','TEST ONLY report summary','reported_facts','[]'::jsonb,'conflicts','[]'::jsonb,'unknowns','[]'::jsonb,'clarification_questions','[]'::jsonb,'context_assessment','[]'::jsonb,'resource_recommendations',jsonb_build_array(jsonb_build_object('resource','flotation device','reason','Reported evacuation need','evidence_ids',jsonb_build_array('report:description'),'excerpts',jsonb_build_array('need evacuation'),'confirmation_needed',true)),'limitations','[]'::jsonb),'provenance',jsonb_build_object('provider','openai','model','controlled-test','schema_version','1','prompt_version','sos-v2','input_hash',repeat('a',64),'evidence_ids',jsonb_build_array('report:description'),'generated_at',clock_timestamp(),'duration_ms',1,'token_usage','{}'::jsonb),'evidence_bundle','{"items":[],"limitations":[]}'::jsonb);
 begin
  perform public.finish_sos_ai_job(a,(j->>'lease_token')::uuid,jsonb_set(result,'{provenance,prompt_version}','"sos-v1"'));
  raise exception 'Accepted an old summary as v2 cleanup';
 exception when invalid_parameter_value then null; end;
 k := public.finish_sos_ai_job(a,(j->>'lease_token')::uuid,result);
 assert k->>'state'='succeeded';
 assert public.finish_sos_ai_job(a,(j->>'lease_token')::uuid,result)=k, 'lost acknowledgement reuses saved result';
 begin perform public.finish_sos_ai_job(a,(j->>'lease_token')::uuid,result || '{"assessment":{}}'); raise exception 'Changed duplicate accepted'; exception when sqlstate 'PT409' then null; end;
 assert (select original->>'people'='3' from public.citizen_sos_requests where reference=r), 'original preserved';
 update public.citizen_sos_requests set original=original || '{"people":4}' where reference=r;
 a := public.enqueue_sos_ai(r,'{"items":[],"limitations":[]}'); j := public.claim_sos_ai_job(array[r]);
 update public.citizen_sos_requests set original=original || '{"people":5}' where reference=r;
 begin perform public.finish_sos_ai_job(a,(j->>'lease_token')::uuid,result); raise exception 'Stale result accepted'; exception when sqlstate 'PT409' then null; end;
 a := public.enqueue_sos_ai(r,'{"items":[],"limitations":[]}'); j := public.claim_sos_ai_job(array[r]);
 update public.sos_ai_jobs set lease_until=clock_timestamp()-interval '1 second' where id=a;
 j := public.claim_sos_ai_job(array[r]); assert j->>'attempts'='2';
 update public.sos_ai_jobs set lease_until=clock_timestamp()-interval '1 second' where id=a;
 assert public.claim_sos_ai_job(array[r]) is null;
 assert (select error_code='lease_expired_uncertain' and state='failed' from public.sos_ai_jobs where id=a);
end $$;
rollback;
