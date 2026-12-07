// Read-only hosted preflight. Prints schema metadata only, never rows or secrets.
const { execFileSync } = require('node:child_process');
const { executable } = require('../supabase/scripts/cloud.cjs');
const sql = `select 'history' as section,jsonb_agg(jsonb_build_object('version',version,'name',name) order by version) as result from supabase_migrations.schema_migrations
union all select 'tables',jsonb_object_agg(name,to_regclass('public.'||name) is not null) from unnest(array['citizen_profiles','volunteer_applications','volunteer_reviewers','sos_reviewers','citizen_sos_requests','sos_mission_assignments','sos_messages','citizen_push_devices','citizen_weather_push_preferences','app_notification_events','monitoring_station_observations']) name
union all select 'functions',coalesce(jsonb_agg(proname order by proname),'[]'::jsonb) from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and proname in ('sos_communication_context','send_sos_message','set_citizen_weather_area','claim_citizen_push_batch','claim_citizen_weather_push_batch','list_app_notifications','ingest_monitoring_snapshot')`;
try {
 const result=execFileSync(executable(), ['db','query','--remote=hakzfybequdjnkczexhy','--read-only',sql,'--output=json'], {stdio:['ignore','pipe','pipe'],timeout:60000});
 process.stdout.write(result);
} catch(error) { console.error(error.stderr?.toString() || 'Read-only notification preflight failed'); process.exitCode=1; }
