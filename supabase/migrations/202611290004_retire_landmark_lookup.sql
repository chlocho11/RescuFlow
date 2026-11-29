begin;

create or replace function public.get_mission_chat_questions(p_reference uuid)
returns text[] language plpgsql security definer set search_path = '' as $$
declare
  context jsonb := public.sos_communication_context(p_reference);
  question constant text := 'How many people need help right now?';
begin
  if context->>'actorRole' is distinct from 'volunteer'
     or (context->>'canSend')::boolean is distinct from true then
    raise exception 'Active assigned Volunteer access required.' using errcode = '42501';
  end if;

  if exists (
    select 1 from public.sos_ai_input_versions v
    join public.sos_ai_jobs j on j.reference=v.reference and j.input_version=v.input_version
      and j.original_hash=v.original_hash and j.state='succeeded'
    join public.sos_ai_assessments a on a.job_id=j.id and a.reference=v.reference and a.input_version=v.input_version
    cross join lateral jsonb_array_elements(a.result#>'{assessment,conflicts}') c
    where v.reference=p_reference and c->>'field'='people' and c->'evidence_ids' ? 'report:description'
  ) and not exists (
    select 1 from public.sos_messages where reference=p_reference and sender_role='volunteer' and body=question
  ) then
    return array[question];
  end if;
  return '{}'::text[];
end;
$$;

drop function public.get_sos_landmark_check(uuid);
drop function public.sos_kk_landmark_result(uuid);
drop function public.base_mission_chat_questions(uuid);
-- Existing private snapshots remain inaccessible to the web roles.
notify pgrst, 'reload schema';
commit;
