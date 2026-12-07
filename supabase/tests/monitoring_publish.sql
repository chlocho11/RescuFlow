begin;
insert into public.sos_reviewers(uid) values('TEST-ONLY-publish-admin'),('TEST-ONLY-publish-other');
do $$ declare d jsonb; d2 jsonb; a jsonb; b jsonb; payload jsonb:=jsonb_build_object('schemaVersion',1,'retrievedAt',now(),'stations','[]'::jsonb); cmd uuid:=gen_random_uuid(); begin
 assert not has_function_privilege('authenticated','public.stage_monitoring_snapshot(text,text,jsonb,jsonb,jsonb,boolean)','execute');
 assert not has_function_privilege('authenticated','public.claim_monitoring_capture(text)','execute');
 assert not has_function_privilege('authenticated','public.publish_monitoring_snapshot(text,uuid,uuid)','execute');
 assert not has_table_privilege('anon','public.monitoring_snapshot_drafts','select');
 assert not has_table_privilege('authenticated','public.monitoring_publish_audit','select');
 assert public.get_monitoring_snapshot('water') is null;
 assert public.get_monitoring_snapshot_versions()='[]'::jsonb;
 perform public.claim_monitoring_capture('TEST-ONLY-publish-admin');
 begin perform public.claim_monitoring_capture('TEST-ONLY-publish-admin'); assert false; exception when sqlstate 'PT429' then null; end;
 begin perform public.stage_monitoring_snapshot('wrong','water',payload,'[]','{}'); assert false; exception when insufficient_privilege then null; end;
 begin perform public.stage_monitoring_snapshot('TEST-ONLY-publish-admin','water',payload||'{"uid":"PRIVATE"}','[]','{}'); assert false; exception when invalid_parameter_value then null; end;
 begin perform public.stage_monitoring_snapshot('TEST-ONLY-publish-admin','water',jsonb_set(payload,'{stations}','[{"gaugeId":"TEST","historyKey":"TEST","sourceStatus":{"private":"not public"}}]'),'[]','{}'); assert false,'Nested public fields rejected'; exception when invalid_parameter_value then null; end;
 d:=public.stage_monitoring_snapshot('TEST-ONLY-publish-admin','water',payload,'[]','{}');
 d2:=public.stage_monitoring_snapshot('TEST-ONLY-publish-admin','water',payload,'[]','{}');
 begin perform public.publish_monitoring_snapshot('TEST-ONLY-publish-admin',(d->>'id')::uuid,cmd); assert false; exception when insufficient_privilege then null; end;
 perform set_config('request.jwt.claims','{"role":"service_role","sub":"TEST-ONLY-publish-other","aud":"rescuflow","iss":"https://securetoken.google.com/rescuflow","email_verified":true}',true);
 begin perform public.publish_monitoring_snapshot('TEST-ONLY-publish-other',(d->>'id')::uuid,cmd); assert false; exception when insufficient_privilege then null; end;
 assert jsonb_array_length(public.get_admin_monitoring_state('TEST-ONLY-publish-other')->'drafts')=0;
 perform set_config('request.jwt.claims','{"role":"service_role","sub":"TEST-ONLY-publish-admin","aud":"rescuflow","iss":"https://securetoken.google.com/rescuflow","email_verified":true}',true);
 assert jsonb_array_length(public.get_admin_monitoring_state('TEST-ONLY-publish-admin')->'drafts')=2;
 a:=public.publish_monitoring_snapshot('TEST-ONLY-publish-admin',(d->>'id')::uuid,cmd);
 assert (a->>'revision')::int=1 and a->'alreadyPublished'='false';
 b:=public.publish_monitoring_snapshot('TEST-ONLY-publish-admin',(d->>'id')::uuid,cmd);
 assert b->'alreadyPublished'='true';
 b:=public.publish_monitoring_snapshot('TEST-ONLY-publish-admin',(d->>'id')::uuid,gen_random_uuid());
 assert b->'alreadyPublished'='true';
 begin perform public.publish_monitoring_snapshot('TEST-ONLY-publish-admin',(d2->>'id')::uuid,cmd); assert false; exception when sqlstate 'PT409' then null; end;
 begin perform public.publish_monitoring_snapshot('TEST-ONLY-publish-admin',(d2->>'id')::uuid,gen_random_uuid()); assert false; exception when sqlstate 'PT409' then null; end;
 assert (select count(*)=1 from public.monitoring_publish_audit);
 assert (public.get_monitoring_snapshot('water')->>'revision')::int=1;
 assert not (public.get_monitoring_snapshot('water') ?| array['owner_uid','actor_uid','report','readings']);
 assert not ((public.get_monitoring_snapshot_versions()->0) ?| array['payload','actor_uid','owner_uid']);
 d2:=public.stage_monitoring_snapshot('TEST-ONLY-publish-admin','water',payload,'[]','{}');
 update public.monitoring_snapshot_drafts set prepared_at=now()-interval '31 minutes' where id=(d2->>'id')::uuid;
 begin perform public.publish_monitoring_snapshot('TEST-ONLY-publish-admin',(d2->>'id')::uuid,gen_random_uuid()); assert false; exception when sqlstate 'PT409' then null; end;
 -- Invalid ingestion rolls back publication and its audit together.
 d2:=public.stage_monitoring_snapshot('TEST-ONLY-publish-admin','water',payload,'[{"stationId":"wrong"}]','{}');
 begin perform public.publish_monitoring_snapshot('TEST-ONLY-publish-admin',(d2->>'id')::uuid,gen_random_uuid()); assert false; exception when invalid_parameter_value then null; end;
 assert (public.get_monitoring_snapshot('water')->>'revision')::int=1;
 assert (select count(*)=1 from public.monitoring_publish_audit);
 -- Reviewer withdrawal stays possible after drafting/publishing, and retries
 -- cannot bypass the current membership check.
 delete from public.sos_reviewers where uid='TEST-ONLY-publish-admin';
 begin perform public.publish_monitoring_snapshot('TEST-ONLY-publish-admin',(d->>'id')::uuid,cmd); assert false; exception when insufficient_privilege then null; end;
 insert into public.sos_reviewers(uid) values('TEST-ONLY-publish-admin');
 -- Current membership is rechecked even for a previously successful command.
 delete from public.sos_reviewers where uid='TEST-ONLY-publish-other';
 begin perform public.get_admin_monitoring_state('TEST-ONLY-publish-other'); assert false; exception when insufficient_privilege then null; end;
end $$;
-- Valid water publication uses actual source timestamps, retains rows on partial
-- capture, and never refreshes older observations just because it was published.
do $$ declare p jsonb; d jsonb; row jsonb; w public.monitoring_station_catalogue%rowtype; reading jsonb; begin
 select * into w from public.monitoring_station_catalogue where station_id='jps-DESAKEMUNING';
 row:=jsonb_build_object('gaugeId','TEST-ONLY','historyKey','DESAKEMUNING','retrievedAt',now(),'sourceStatus','read','observedAt',now()-interval '10 minutes','levelM',3,'thresholds',jsonb_build_object('alertM',1,'warningM',2,'dangerM',3));
 reading:=jsonb_build_object('stationId',w.station_id,'kind','water','stationName',w.station_name,'lat',w.latitude,'lng',w.longitude,'value',3,'observedAt',to_char(now()-interval '10 minutes','YYYY-MM-DD"T"HH24:MI:SSOF'),'thresholds',row->'thresholds');
 p:=jsonb_build_object('schemaVersion',1,'retrievedAt',now(),'stations',jsonb_build_array(row));
 d:=public.stage_monitoring_snapshot('TEST-ONLY-publish-admin','water',p,jsonb_build_array(reading),'{}');
 perform public.publish_monitoring_snapshot('TEST-ONLY-publish-admin',(d->>'id')::uuid,gen_random_uuid());
 assert (select value=3 from public.monitoring_station_observations where station_id=w.station_id);
 p:=jsonb_set(p,'{stations,0,levelM}','null'); p:=jsonb_set(p,'{stations,0,sourceStatus}','"unavailable"');
 d:=public.stage_monitoring_snapshot('TEST-ONLY-publish-admin','water',p,'[]','{}');
 assert d->'payload'->'stations'->0=row;
 perform public.publish_monitoring_snapshot('TEST-ONLY-publish-admin',(d->>'id')::uuid,gen_random_uuid());
 d:=public.stage_monitoring_snapshot('TEST-ONLY-publish-admin','water',jsonb_set(p,'{stations}','[]'),'[]','{}');
 assert d->'payload'->'stations'->0=row;
end $$;
set local role anon;
do $$ begin assert (public.get_monitoring_snapshot('water')->>'revision')::int=3; assert jsonb_array_length(public.get_monitoring_snapshot_versions())=1; end $$;
reset role;
rollback;
