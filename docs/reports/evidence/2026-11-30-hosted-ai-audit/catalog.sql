-- Metadata only. Execute using Supabase CLI db query --read-only.
select jsonb_build_object(
  'database_time', now(),
  'migrations', (select jsonb_agg(jsonb_build_object('version',version,'name',name) order by version)
    from supabase_migrations.schema_migrations),
  'relations', (select jsonb_agg(jsonb_build_object('name',c.relname,'rls',c.relrowsecurity) order by c.relname)
    from pg_class c join pg_namespace n on n.oid=c.relnamespace where n.nspname='public'
    and c.relname in ('citizen_sos_requests','sos_review_decisions','sos_reviewers','volunteer_applications',
      'sos_mission_assignments','sos_messages','sos_ai_input_versions','sos_ai_jobs','sos_ai_assessments',
      'sos_ai_resource_reviews','area_ai_briefings','sos_landmark_snapshots')),
  'review_columns', (select jsonb_agg(column_name order by ordinal_position) from information_schema.columns
    where table_schema='public' and table_name='sos_review_decisions'),
  'routines', (select jsonb_agg(jsonb_build_object('name',p.proname,
      'arguments',pg_get_function_identity_arguments(p.oid),'security_definer',p.prosecdef,
      'config',p.proconfig,'definition_md5',md5(pg_get_functiondef(p.oid)),'body_md5',md5(p.prosrc),
      'authenticated_execute',has_function_privilege('authenticated',p.oid,'EXECUTE'),
      'anon_execute',has_function_privilege('anon',p.oid,'EXECUTE')) order by p.proname)
    from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public'
    and p.proname in ('firebase_owner','can_review_citizen_sos','review_citizen_sos','apply_citizen_sos_review',
      'review_citizen_sos_with_priority','sos_priority_snapshot','priority_level','priority_reason','priority_order',
      'get_sos_ai_assessment','enqueue_sos_ai','claim_sos_ai_job','finish_sos_ai_job','fail_sos_ai_job',
      'track_sos_ai_input_version','sos_ai_evidence_stale','review_sos_ai_resources','get_mission_ai_resources',
      'get_area_ai_briefing','sos_communication_context','get_mission_chat_questions','get_sos_landmark_check',
      'sos_kk_landmark_result','base_mission_chat_questions')),
  'sos_triggers', (select jsonb_agg(jsonb_build_object('name',t.tgname,'definition',pg_get_triggerdef(t.oid)) order by t.tgname)
    from pg_trigger t join pg_class c on c.oid=t.tgrelid join pg_namespace n on n.oid=c.relnamespace
    where n.nspname='public' and c.relname='citizen_sos_requests' and not t.tgisinternal)
) as audit;
