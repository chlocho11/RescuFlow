begin;

create function public.admin_mission_volunteer_names(p_references uuid[])
returns table (reference uuid, volunteer_name text)
language plpgsql stable security definer set search_path = '' as $$
begin
  if public.can_review_citizen_sos() is not true then
    raise exception 'SOS reviewer access required.' using errcode = '42501';
  end if;
  if p_references is null or cardinality(p_references) > 100 then
    raise exception 'At most 100 mission references are allowed.' using errcode = '22023';
  end if;
  return query
    select a.sos_id,
      case when jsonb_typeof(v.profile_data->'fullName') = 'string'
        then nullif(left(btrim(v.profile_data->>'fullName'), 200), '') else null end
    from public.sos_mission_assignments a
    join public.citizen_sos_requests r on r.sos_id = a.sos_id
    left join public.volunteer_applications v on v.firebase_uid = a.volunteer_firebase_uid
    where a.sos_id = any(p_references)
      and r.sos_status in ('assigned', 'en_route', 'assistance_in_progress', 'completed');
end;
$$;
revoke all on function public.admin_mission_volunteer_names(uuid[]) from public, anon;
grant execute on function public.admin_mission_volunteer_names(uuid[]) to authenticated;

commit;
