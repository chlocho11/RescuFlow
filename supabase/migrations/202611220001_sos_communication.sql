begin;

create table public.sos_messages (
  id uuid primary key default gen_random_uuid(),
  message_order bigint generated always as identity unique,
  reference uuid not null references public.citizen_sos_requests(reference) on delete cascade,
  sender_uid text not null,
  sender_role text not null check (sender_role in ('citizen', 'volunteer')),
  client_id uuid not null,
  body text not null check (body = btrim(body) and char_length(body) between 1 and 2000),
  created_at timestamptz not null default clock_timestamp(),
  unique (reference, sender_uid, client_id)
);
create index sos_messages_conversation_order on public.sos_messages(reference, message_order desc);
alter table public.sos_messages enable row level security;
revoke all on public.sos_messages from public, anon, authenticated;
revoke all on sequence public.sos_messages_message_order_seq from public, anon, authenticated;
grant all on public.sos_messages to service_role;
grant usage, select on sequence public.sos_messages_message_order_seq to service_role;

-- Internal context only. Lock application before request, matching mission progress
-- and acceptance. The request lock serializes sends with completion. Approval's
-- shared lock prevents revocation between eligibility checking and the write.
create function public.sos_communication_context(p_reference uuid)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  actor text := auth.jwt()->>'sub';
  assigned_uid text;
  request public.citizen_sos_requests%rowtype;
  volunteer public.volunteer_applications%rowtype;
  citizen_profile jsonb;
  actor_role text;
  can_send boolean;
  partner_name text;
  partner_phone text;
begin
  if not public.firebase_owner(actor) then
    raise exception 'Conversation access denied.' using errcode = '42501';
  end if;
  select volunteer_uid into assigned_uid from public.sos_mission_assignments where reference = p_reference;
  select * into volunteer from public.volunteer_applications where uid = assigned_uid for share;
  select * into request from public.citizen_sos_requests where reference = p_reference for update;
  -- Recheck assignment while holding the mission's serialization lock.
  perform 1 from public.sos_mission_assignments where reference = p_reference and volunteer_uid = assigned_uid for share;
  if not found or request.reference is null or request.status not in ('assigned','en_route','assistance_in_progress','completed') then
    raise exception 'Conversation access denied.' using errcode = '42501';
  end if;
  if actor = request.uid then
    actor_role := 'citizen';
  elsif actor = assigned_uid and volunteer.status = 'approved' then
    actor_role := 'volunteer';
  else
    raise exception 'Conversation access denied.' using errcode = '42501';
  end if;
  can_send := request.status in ('assigned','en_route','assistance_in_progress') and coalesce(volunteer.status = 'approved',false);
  if actor_role = 'citizen' then
    if jsonb_typeof(volunteer.profile->'fullName') = 'string' then partner_name := nullif(btrim(volunteer.profile->>'fullName'),''); end if;
    if jsonb_typeof(volunteer.profile->'phone') = 'string' then partner_phone := nullif(btrim(volunteer.profile->>'phone'),''); end if;
  else
    select profile into citizen_profile from public.citizen_profiles where uid = request.uid;
    if jsonb_typeof(request.original->'contact'->'fullName') = 'string' then partner_name := nullif(btrim(request.original->'contact'->>'fullName'),''); end if;
    if jsonb_typeof(request.original->'contact'->'phone') = 'string' then partner_phone := nullif(btrim(request.original->'contact'->>'phone'),''); end if;
    if partner_name is null and jsonb_typeof(citizen_profile->'fullName') = 'string' then partner_name := nullif(btrim(citizen_profile->>'fullName'),''); end if;
    if partner_phone is null and jsonb_typeof(citizen_profile->'phone') = 'string' then partner_phone := nullif(btrim(citizen_profile->>'phone'),''); end if;
  end if;
  return jsonb_build_object('reference',request.reference,'status',request.status,'actorRole',actor_role,
    'canSend',can_send,'partner',jsonb_build_object('name',partner_name,'phone',case when can_send then partner_phone else null end));
end;
$$;
revoke all on function public.sos_communication_context(uuid) from public, anon, authenticated, service_role;

create function public.sos_conversation(p_reference uuid)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare context jsonb; messages jsonb; has_older boolean;
begin
  context := public.sos_communication_context(p_reference);
  select coalesce(jsonb_agg(jsonb_build_object('id',id,'senderRole',sender_role,'text',body,'at',created_at) order by message_order),'[]'::jsonb)
    into messages from (select * from public.sos_messages where reference = p_reference order by message_order desc limit 100) latest;
  select exists(select 1 from public.sos_messages where reference = p_reference order by message_order desc offset 100 limit 1) into has_older;
  return context || jsonb_build_object('messages',messages,'hasOlder',has_older);
end;
$$;

create function public.send_sos_message(p_reference uuid, p_client_id uuid, p_text text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  context jsonb;
  actor text := auth.jwt()->>'sub';
  clean_text text := btrim(p_text);
  message public.sos_messages%rowtype;
begin
  -- Authorize before checking duplicate keys, including completed retries.
  context := public.sos_communication_context(p_reference);
  if p_client_id is null or clean_text is null or char_length(clean_text) not between 1 and 2000 then
    raise exception 'Provide a message of 1 to 2000 characters and a client ID.' using errcode = '22023';
  end if;
  select * into message from public.sos_messages where reference = p_reference and sender_uid = actor and client_id = p_client_id;
  if found then
    if message.body is distinct from clean_text then
      raise exception 'This message ID was already used.' using errcode = 'PT409';
    end if;
  else
    if not (context->>'canSend')::boolean then
      raise exception 'This conversation is read-only.' using errcode = 'PT409';
    end if;
    insert into public.sos_messages(reference,sender_uid,sender_role,client_id,body)
      values (p_reference,actor,context->>'actorRole',p_client_id,clean_text) returning * into message;
  end if;
  return jsonb_build_object('id',message.id,'senderRole',message.sender_role,'text',message.body,'at',message.created_at);
end;
$$;
revoke all on function public.sos_conversation(uuid), public.send_sos_message(uuid,uuid,text) from public, anon, authenticated;
grant execute on function public.sos_conversation(uuid), public.send_sos_message(uuid,uuid,text) to authenticated;
notify pgrst, 'reload schema';
commit;
