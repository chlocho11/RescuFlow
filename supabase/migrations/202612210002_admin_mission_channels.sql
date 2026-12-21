begin;
create table public.admin_mission_messages (
 id uuid primary key default gen_random_uuid(),
 message_order bigint generated always as identity unique,
 sos_id uuid not null references public.citizen_sos_requests(sos_id),
 channel text not null check (channel in ('citizen','volunteer')),
 participant_uid text not null,
 sender_uid text not null,
 sender_role text not null check (sender_role in ('admin','citizen','volunteer')),
 client_id uuid not null,
 body text not null check (body=btrim(body) and char_length(body) between 1 and 2000),
 created_at timestamptz not null default clock_timestamp(),
 unique(sos_id,channel,participant_uid,sender_uid,client_id)
);
create index admin_mission_messages_order on public.admin_mission_messages(sos_id,channel,message_order desc);
alter table public.admin_mission_messages enable row level security;
revoke all on public.admin_mission_messages from public,anon,authenticated;
revoke all on sequence public.admin_mission_messages_message_order_seq from public,anon,authenticated;

create function public.admin_mission_channel_context(p_reference uuid,p_channel text)
returns jsonb language plpgsql security definer set search_path='' as $$
declare actor text:=auth.jwt()->>'sub'; request public.citizen_sos_requests%rowtype; assigned text; volunteer_status text; actor_role text;
begin
 if p_channel is null or p_channel not in ('citizen','volunteer') or not public.firebase_owner(actor) then raise exception 'Conversation access denied.' using errcode='42501'; end if;
 select volunteer_firebase_uid into assigned from public.sos_mission_assignments where sos_id=p_reference;
 select application_status into volunteer_status from public.volunteer_applications where firebase_uid=assigned for share;
 select * into request from public.citizen_sos_requests where sos_id=p_reference for update;
 perform 1 from public.sos_mission_assignments where sos_id=p_reference and volunteer_firebase_uid=assigned for share;
 if not found then raise exception 'Conversation access denied.' using errcode='42501'; end if;
 if request.sos_id is null or assigned is null or request.sos_status not in ('assigned','en_route','assistance_in_progress','completed') then raise exception 'Conversation access denied.' using errcode='42501'; end if;
 if public.can_review_citizen_sos() then actor_role:='admin';
 elsif p_channel='citizen' and actor=request.citizen_firebase_uid then actor_role:='citizen';
 elsif p_channel='volunteer' and actor=assigned and volunteer_status='approved' then actor_role:='volunteer';
 else raise exception 'Conversation access denied.' using errcode='42501'; end if;
 return jsonb_build_object('reference',p_reference,'channel',p_channel,'actorRole',actor_role,'participantUid',case when p_channel='citizen' then request.citizen_firebase_uid else assigned end,'canSend',request.sos_status<>'completed' and coalesce(volunteer_status='approved',false));
end $$;
revoke all on function public.admin_mission_channel_context(uuid,text) from public,anon,authenticated;

create function public.admin_mission_chat_read(p_reference uuid,p_channel text)
returns jsonb language plpgsql security definer set search_path='' as $$
declare context jsonb; messages jsonb;
begin
 context:=public.admin_mission_channel_context(p_reference,p_channel);
 select coalesce(jsonb_agg(jsonb_build_object('id',id,'senderRole',sender_role,'text',body,'at',created_at) order by message_order),'[]'::jsonb) into messages
 from (select * from public.admin_mission_messages where sos_id=p_reference and channel=p_channel and participant_uid=context->>'participantUid' order by message_order desc limit 100) latest;
 return (context - 'participantUid') || jsonb_build_object('messages',messages);
end $$;

create function public.admin_mission_chat_send(p_reference uuid,p_channel text,p_client_id uuid,p_text text)
returns jsonb language plpgsql security definer set search_path='' as $$
declare context jsonb; actor text:=auth.jwt()->>'sub'; clean text:=btrim(p_text); message public.admin_mission_messages%rowtype;
begin
 context:=public.admin_mission_channel_context(p_reference,p_channel);
 if p_client_id is null or clean is null or char_length(clean) not between 1 and 2000 then raise exception 'Invalid message.' using errcode='22023'; end if;
 select * into message from public.admin_mission_messages where sos_id=p_reference and channel=p_channel and participant_uid=context->>'participantUid' and sender_uid=actor and client_id=p_client_id;
 if found then
  if message.body is distinct from clean then raise exception 'Message ID already used.' using errcode='PT409'; end if;
 else
  if not (context->>'canSend')::boolean then raise exception 'Conversation is read-only.' using errcode='PT409'; end if;
  insert into public.admin_mission_messages(sos_id,channel,participant_uid,sender_uid,sender_role,client_id,body) values(p_reference,p_channel,context->>'participantUid',actor,context->>'actorRole',p_client_id,clean) returning * into message;
 end if;
 return jsonb_build_object('id',message.id,'senderRole',message.sender_role,'text',message.body,'at',message.created_at);
end $$;
revoke all on function public.admin_mission_chat_read(uuid,text),public.admin_mission_chat_send(uuid,text,uuid,text) from public,anon;
grant execute on function public.admin_mission_chat_read(uuid,text),public.admin_mission_chat_send(uuid,text,uuid,text) to authenticated;
notify pgrst,'reload schema';
commit;
