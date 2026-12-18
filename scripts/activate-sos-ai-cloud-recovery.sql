-- ACTIVATION RUNBOOK ONLY. Never run automatically or as part of tests/migrations.
-- Requires separate owner approval for hosting, API allowance and extensions.
-- Installs no extension and enables neither intake, budget nor wake settings.
-- Configure and verify the endpoint before a final explicit enable operation.
begin;
do $$
begin
  if not exists(select 1 from pg_catalog.pg_extension where extname='pg_cron')
    or not exists(select 1 from pg_catalog.pg_extension where extname='pg_net')
    or to_regprocedure('cron.schedule(text,text,text)') is null
    or to_regprocedure('public.wake_sos_ai_cloud_runtime()') is null then
    raise exception 'Approved pg_cron, pg_net and runtime migration are required.';
  end if;
  if not exists(select 1 from public.sos_ai_cloud_wake_settings where singleton_key and not is_enabled) then
    raise exception 'Keep runtime wake disabled while configuring recovery.';
  end if;
end $$;
-- Required for throttled bursts, lost HTTP delivery and cold-start failures.
-- The command itself contains no endpoint, bearer token, identity or SOS text.
select cron.schedule('rescuflow-sos-ai-recovery','* * * * *','select public.wake_sos_ai_cloud_runtime()');
commit;
