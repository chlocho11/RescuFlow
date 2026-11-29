begin;

-- Project two optional prompts, never the private assessment or a guessed shop.
create function public.get_mission_chat_questions(p_reference uuid)
returns text[] language plpgsql security definer set search_path = '' as $$
declare
  context jsonb := public.sos_communication_context(p_reference);
  assessment jsonb;
  questions text[] := '{}';
begin
  if context->>'actorRole' <> 'volunteer' or not (context->>'canSend')::boolean then
    raise exception 'Active assigned Volunteer access required.' using errcode = '42501';
  end if;
  select a.result->'assessment' into assessment
    from public.sos_ai_input_versions v
    join public.sos_ai_jobs j on j.reference=v.reference and j.input_version=v.input_version
      and j.original_hash=v.original_hash and j.state='succeeded'
    join public.sos_ai_assessments a on a.job_id=j.id and a.reference=v.reference and a.input_version=v.input_version
    where v.reference=p_reference;

  if exists (select 1 from jsonb_array_elements(assessment->'conflicts') c
             where c->>'field'='people' and c->'evidence_ids' ? 'report:description') then
    questions := array_append(questions, 'How many people need help right now?');
  end if;
  if exists (select 1 from jsonb_array_elements(assessment->'reported_facts') f
             where f->>'field'='location_clue' and f->'evidence_ids' ? 'report:description'
               and f->>'value' ~* '\mKK\M')
     and exists (select 1 from jsonb_array_elements_text(assessment->'unknowns') u(detail)
                 where detail ~* '\mKK\M') then
    questions := array_append(questions, 'What shop or sign can you see near you?');
  end if;

  return array(select question from unnest(questions) with ordinality q(question, position)
    where not exists (select 1 from public.sos_messages m where m.reference=p_reference
      and m.sender_role='volunteer' and m.body=q.question) order by position);
end;
$$;

revoke all on function public.get_mission_chat_questions(uuid) from public, anon, authenticated;
grant execute on function public.get_mission_chat_questions(uuid) to authenticated;
notify pgrst, 'reload schema';
commit;
