"""Rollback-only tests against the named LOCAL Docker database. No network wakes.

Uses psql over docker exec, never a hosted URL or environment credentials.
"""
import subprocess



SQL = r"""
create function pg_temp.assert(ok boolean, label text) returns void language plpgsql as $$
begin if ok is distinct from true then raise exception 'FAIL: %',label; end if; end $$;
create function pg_temp.reject(sql text,label text) returns void language plpgsql as $$
begin
 begin execute sql; exception when others then return; end;
 raise exception 'FAIL: accepted %',label;
end $$;
select pg_temp.assert(to_regprocedure('public.read_sos_ai_runtime_budget(text)') is not null,'runtime budget command exists');
select pg_temp.assert(not has_function_privilege('anon','public.read_sos_ai_runtime_budget(text)','execute'),'anon denied');
select pg_temp.assert(not has_function_privilege('authenticated','public.reserve_sos_ai_runtime_call(text,uuid,uuid)','execute'),'authenticated reserve denied');
select pg_temp.assert(not has_table_privilege('authenticated','public.sos_ai_runtime_budgets','select'),'private budget table');
do $$ declare role_name text; signature text; table_name text;
begin
 foreach role_name in array array['anon','authenticated'] loop
  foreach signature in array array['read_sos_ai_runtime_budget(text)','reserve_sos_ai_runtime_call(text,uuid,uuid)','settle_sos_ai_runtime_call(uuid,numeric)','wake_sos_ai_cloud_runtime()','trigger_sos_ai_cloud_runtime()'] loop
   perform pg_temp.assert(not has_function_privilege(role_name,'public.'||signature,'execute'),'browser RPC denied');
  end loop;
  foreach table_name in array array['sos_ai_runtime_budgets','sos_ai_runtime_reservations','sos_ai_cloud_wake_settings'] loop
   perform pg_temp.assert(not has_table_privilege(role_name,'public.'||table_name,'select,insert,update,delete'),'browser table denied');
  end loop;
 end loop;
end $$;
select pg_temp.assert(not (select is_enabled from public.sos_ai_cloud_wake_settings),'wake disabled by default');
select pg_temp.assert(public.wake_sos_ai_cloud_runtime() is null,'disabled wake produces no HTTP');
insert into public.sos_ai_runtime_budgets(budget_id,budget_usd,max_calls,expires_at)
 values('test-runtime',.06,2,clock_timestamp()+interval '1 hour');
select pg_temp.assert(not (public.read_sos_ai_runtime_budget('test-runtime')->>'available')::boolean,'budget disabled by default');
update public.sos_ai_runtime_budgets set is_enabled=true where budget_id='test-runtime';
select pg_temp.assert((public.read_sos_ai_runtime_budget('test-runtime')->>'available')::boolean,'enabled allowance available');
select pg_temp.assert(not (public.read_sos_ai_runtime_budget('missing')->>'available')::boolean,'missing fails closed');
update public.sos_ai_submission_settings set is_enabled=true;
insert into public.citizen_sos_requests(sos_id,citizen_firebase_uid,submission_key,original_report_data)
select gen_random_uuid(),'TEST-ONLY-cloud-runtime',gen_random_uuid(),
 '{"description":"TEST ONLY cloud runtime rollback","people":1,"emergency":"Flood","extraHelp":[],"location":{"point":{"lat":3.1,"lng":101.5},"confirmed":true}}'::jsonb
from generate_series(1,6);
create temp table test_jobs as select j.job_id as id,j.sos_id as reference,gen_random_uuid() token,row_number() over(order by j.job_id) n
from public.sos_ai_jobs j join public.citizen_sos_requests r on r.sos_id=j.sos_id where r.citizen_firebase_uid='TEST-ONLY-cloud-runtime';
update public.sos_ai_jobs j set job_status='processing',processing_attempt_count=1,lease_token=t.token,lease_expires_at=clock_timestamp()+interval '1 hour',evidence_sealed_at=clock_timestamp() from test_jobs t where t.id=j.job_id;
select pg_temp.reject(format('select public.reserve_sos_ai_runtime_call(%L,%L,%L)','test-runtime',id,gen_random_uuid()),'wrong lease') from test_jobs where n=1;
update public.sos_ai_jobs set evidence_sealed_at=null where job_id=(select id from test_jobs where n=1);
select pg_temp.reject(format('select public.reserve_sos_ai_runtime_call(%L,%L,%L)','test-runtime',id,token),'unsealed evidence') from test_jobs where n=1;
update public.sos_ai_jobs set evidence_sealed_at=clock_timestamp(),lease_expires_at=clock_timestamp()-interval '1 second' where job_id=(select id from test_jobs where n=1);
select pg_temp.reject(format('select public.reserve_sos_ai_runtime_call(%L,%L,%L)','test-runtime',id,token),'expired lease') from test_jobs where n=1;
update public.sos_ai_jobs set lease_expires_at=clock_timestamp()+interval '1 hour' where job_id=(select id from test_jobs where n=1);
create temp table test_reservations as select public.reserve_sos_ai_runtime_call('test-runtime',id,token) id from test_jobs where n=1;
select pg_temp.assert((public.read_sos_ai_runtime_budget('test-runtime')->>'committed_usd')::numeric=.03,'unknown outcome retains full reserve');
select pg_temp.reject(format('select public.reserve_sos_ai_runtime_call(%L,%L,%L)','test-runtime',id,token),'same job duplicate') from test_jobs where n=1;
select pg_temp.reject(format('select public.settle_sos_ai_runtime_call(%L,0.031)',id),'oversized settlement') from test_reservations;
select pg_temp.reject(format('select public.settle_sos_ai_runtime_call(%L,-0.01)',id),'negative settlement') from test_reservations;
select pg_temp.reject(format('select public.settle_sos_ai_runtime_call(%L,%L)',id,'NaN'),'NaN settlement') from test_reservations;
select public.settle_sos_ai_runtime_call(id,.001) from test_reservations;
select pg_temp.assert((public.read_sos_ai_runtime_budget('test-runtime')->>'committed_usd')::numeric=.001,'settlement releases only unused reserve');
select pg_temp.reject(format('select public.settle_sos_ai_runtime_call(%L,0)',id),'settlement once only') from test_reservations;
select public.reserve_sos_ai_runtime_call('test-runtime',id,token) from test_jobs where n=2;
select pg_temp.assert(not (public.read_sos_ai_runtime_budget('test-runtime')->>'available')::boolean,'call limit');
select pg_temp.reject(format('select public.reserve_sos_ai_runtime_call(%L,%L,%L)','test-runtime',id,token),'call limit reserve') from test_jobs where n=3;
insert into public.sos_ai_runtime_budgets(budget_id,budget_usd,max_calls,expires_at,is_enabled) values('test-second',.03,10,clock_timestamp()+interval '1 hour',true);
select pg_temp.reject(format('select public.reserve_sos_ai_runtime_call(%L,%L,%L)','test-second',id,token),'duplicate across budgets') from test_jobs where n=1;
select public.reserve_sos_ai_runtime_call('test-second',id,token) from test_jobs where n=3;
select pg_temp.assert(not (public.read_sos_ai_runtime_budget('test-second')->>'available')::boolean,'dollar limit');
select pg_temp.reject(format('select public.reserve_sos_ai_runtime_call(%L,%L,%L)','test-second',id,token),'dollar limit reserve') from test_jobs where n=4;
insert into public.sos_ai_runtime_budgets(budget_id,budget_usd,max_calls,expires_at,is_enabled) values('test-expired',1,10,clock_timestamp()-interval '1 second',true);
select pg_temp.assert(not (public.read_sos_ai_runtime_budget('test-expired')->>'available')::boolean,'expiry');
select pg_temp.reject(format('select public.reserve_sos_ai_runtime_call(%L,%L,%L)','test-expired',id,token),'expired allowance reserve') from test_jobs where n=4;
insert into public.sos_ai_runtime_budgets(budget_id,budget_usd,max_calls,expires_at,is_enabled) values('test-current',1,10,clock_timestamp()+interval '1 hour',true);
update public.citizen_sos_requests set sos_status='approved' where sos_id=(select reference from test_jobs where n=4);
select pg_temp.reject(format('select public.reserve_sos_ai_runtime_call(%L,%L,%L)','test-current',id,token),'reviewed report') from test_jobs where n=4;
update public.sos_ai_input_versions set input_version=input_version+1 where sos_id=(select reference from test_jobs where n=5);
select pg_temp.reject(format('select public.reserve_sos_ai_runtime_call(%L,%L,%L)','test-current',id,token),'changed original version') from test_jobs where n=5;
update public.sos_ai_jobs set processing_attempt_count=2 where job_id=(select id from test_jobs where n=6);
select pg_temp.reject(format('select public.reserve_sos_ai_runtime_call(%L,%L,%L)','test-current',id,token),'nonprimary attempt') from test_jobs where n=6;
-- Missing extensions/secrets must fail closed without attempting network.
update public.sos_ai_cloud_wake_settings set is_enabled=true,budget_id='test-current';
select pg_temp.assert(public.wake_sos_ai_cloud_runtime() is null,'unconfigured wake fails closed');
select pg_temp.assert((select count(*) from public.citizen_sos_requests where citizen_firebase_uid='TEST-ONLY-cloud-runtime')=6,'durable originals preserved in transaction');
-- LOCAL recording stub only: no extension install and no outbound request.
select pg_temp.assert(to_regclass('net.http_request_queue') is null,'stub test requires absent pg_net');
create schema net;
create table net.http_request_queue(id bigint generated always as identity,url text,headers jsonb,body jsonb,timeout_ms integer);
create function net.http_post(url text,headers jsonb,body jsonb,timeout_milliseconds integer) returns bigint language sql as $$
 insert into net.http_request_queue(url,headers,body,timeout_ms) values(url,headers,body,timeout_milliseconds) returning id;
$$;
create function pg_temp.public_wake_jwt(role_name text,project_ref text) returns text language sql as $$
 select 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.' ||
 translate(rtrim(replace(encode(convert_to(jsonb_build_object('role',role_name,'ref',project_ref)::text,'UTF8'),'base64'),E'\n',''),'='),'+/','-_') || '.TEST_ONLY_SIGNATURE';
$$;
select vault.create_secret('https://abcdefghijklmnopqrst.supabase.co/functions/v1/sos-ai-wake','TEST-ONLY-runtime-endpoint');
select vault.create_secret(pg_temp.public_wake_jwt('anon','abcdefghijklmnopqrst'),'TEST-ONLY-runtime-token');
update public.sos_ai_cloud_wake_settings set endpoint_secret_name='TEST-ONLY-runtime-endpoint',public_anon_jwt_secret_name='TEST-ONLY-runtime-token';
-- Add one genuine pending job through the normal insert/queue triggers.
insert into public.citizen_sos_requests(citizen_firebase_uid,submission_key,original_report_data) values('TEST-ONLY-cloud-runtime',gen_random_uuid(),'{"description":"TEST ONLY wake trigger","people":1,"extraHelp":[]}'::jsonb);
select pg_temp.assert((select count(*) from net.http_request_queue)=1,'insert trigger enqueues configured wake');
select pg_temp.assert((select body='{}'::jsonb and timeout_ms=120000 and headers->>'Authorization'='Bearer '||pg_temp.public_wake_jwt('anon','abcdefghijklmnopqrst') from net.http_request_queue),'minimal public anon wake request');
select pg_temp.assert(public.wake_sos_ai_cloud_runtime() is null,'global throttle');
update public.sos_ai_cloud_wake_settings set last_wake_at=clock_timestamp()-interval '6 seconds';
grant select on net.http_request_queue to public;
select pg_temp.assert(public.wake_sos_ai_cloud_runtime() is not null,'public transport queue contains only public credential');
update public.sos_ai_cloud_wake_settings set last_wake_at=clock_timestamp()-interval '6 seconds';
grant select on net.http_request_queue to authenticated;
select pg_temp.assert(public.wake_sos_ai_cloud_runtime() is not null,'browser-readable transport does not block public wake');
update public.sos_ai_cloud_wake_settings set last_wake_at=clock_timestamp()-interval '6 seconds';
-- Private/malformed/wrong-project credentials must never reach pg_net.
select vault.create_secret(pg_temp.public_wake_jwt('service_role','abcdefghijklmnopqrst'),'TEST-ONLY-runtime-service-role');
select vault.create_secret(pg_temp.public_wake_jwt('anon','zyxwvutsrqponmlkjihg'),'TEST-ONLY-runtime-wrong-ref');
select vault.create_secret('TEST-ONLY-private-cloud-token-0123456789012345','TEST-ONLY-runtime-malformed');
select vault.create_secret('eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.b.TEST_ONLY_SIGNATURE','TEST-ONLY-runtime-bad-base64');
select vault.create_secret('eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.bm90LWpzb24.TEST_ONLY_SIGNATURE','TEST-ONLY-runtime-bad-json');
select vault.create_secret(pg_temp.public_wake_jwt('authenticated','abcdefghijklmnopqrst'),'TEST-ONLY-runtime-user-role');
do $$ declare secret_name text;
begin
 foreach secret_name in array array['TEST-ONLY-runtime-service-role','TEST-ONLY-runtime-wrong-ref','TEST-ONLY-runtime-malformed','TEST-ONLY-runtime-bad-base64','TEST-ONLY-runtime-bad-json','TEST-ONLY-runtime-user-role'] loop
  update public.sos_ai_cloud_wake_settings set public_anon_jwt_secret_name=secret_name;
  perform pg_temp.assert(public.wake_sos_ai_cloud_runtime() is null,'private or malformed token rejected');
  perform pg_temp.assert((select count(*) from net.http_request_queue)=3,'rejected token never enqueued');
 end loop;
end $$;
update public.sos_ai_cloud_wake_settings set public_anon_jwt_secret_name='TEST-ONLY-runtime-token';
select vault.create_secret('https://example.com/internal/process-one','TEST-ONLY-runtime-invalid');
update public.sos_ai_cloud_wake_settings set endpoint_secret_name='TEST-ONLY-runtime-invalid';
select pg_temp.assert(public.wake_sos_ai_cloud_runtime() is null,'untrusted endpoint blocked');
update public.sos_ai_cloud_wake_settings set endpoint_secret_name='TEST-ONLY-runtime-endpoint';
select pg_temp.assert(public.wake_sos_ai_cloud_runtime() is not null,'private recovery wake');
select pg_temp.assert((select count(*) from net.http_request_queue)=4,'only valid public anon wakes recorded');
select pg_temp.assert((select bool_and(headers->>'Authorization'='Bearer '||pg_temp.public_wake_jwt('anon','abcdefghijklmnopqrst')) from net.http_request_queue),'no private credential in transport');
-- Wake failure cannot abort an original SOS insert.
create or replace function net.http_post(url text,headers jsonb,body jsonb,timeout_milliseconds integer) returns bigint language plpgsql as $$
begin raise exception 'TEST ONLY transport unavailable'; end $$;
update public.sos_ai_cloud_wake_settings set last_wake_at=null;
insert into public.citizen_sos_requests(citizen_firebase_uid,submission_key,original_report_data) values('TEST-ONLY-cloud-runtime',gen_random_uuid(),'{"description":"TEST ONLY failed wake preserves original","people":1,"extraHelp":[]}'::jsonb);
select pg_temp.assert((select count(*) from public.citizen_sos_requests where citizen_firebase_uid='TEST-ONLY-cloud-runtime')=8,'failed wake preserves original');
"""


def run():
    # This current-contract check requires the complete migrated local schema.
    # RPC arguments, JSON results and test temp-table aliases retain their names.
    guard = """do $$ begin
      if not exists(select 1 from information_schema.columns where table_schema='public'
        and table_name='sos_ai_runtime_budgets' and column_name='budget_id') then
        raise exception 'Apply the complete current local schema, including column renames, before this test.';
      end if;
    end $$;"""
    sql = ('begin;\n' + guard + '\n' + SQL + '\nrollback;\n'
        "select 'CLEAN' where not exists(select 1 from public.citizen_sos_requests where citizen_firebase_uid='TEST-ONLY-cloud-runtime') "
        "and not exists(select 1 from vault.decrypted_secrets where name like 'TEST-ONLY-runtime-%');\n")
    result = subprocess.run(['docker','exec','-i','supabase_db_RescuFlow','psql','-X','-q','-v','ON_ERROR_STOP=1','-U','postgres','-d','postgres'],input=sql,text=True,capture_output=True)
    if result.returncode:
        raise SystemExit(result.stderr)
    assert 'CLEAN' in result.stdout, 'Rollback cleanup not confirmed'
    print('PASS: private RPCs/tables, disabled defaults, lease/version/review guards, unknown reserve, settlement, duplicate/call/dollar/expiry limits, public Edge wake recording stub, JWT role/project/format/URL/throttle guards, failed wake original preservation, rollback. No HTTP, secrets or test records retained.')


if __name__ == '__main__':
    run()
