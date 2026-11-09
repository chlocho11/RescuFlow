begin;

create sequence public.volunteer_display_code_seq minvalue 1000 maxvalue 9999 no cycle;
revoke all on sequence public.volunteer_display_code_seq from public, anon, authenticated;

create unique index volunteer_display_code_unique
  on public.volunteer_applications ((profile->>'volunteerCode'))
  where profile ? 'volunteerCode';

create function public.set_volunteer_display_code() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  existing_code text;
begin
  if tg_op = 'UPDATE' then
    existing_code := old.profile->>'volunteerCode';
  end if;
  if existing_code is null and new.status = 'approved' then
    existing_code := nextval('public.volunteer_display_code_seq'::regclass)::text;
  end if;
  if existing_code is not null then
    new.profile := jsonb_set(new.profile, '{volunteerCode}', to_jsonb(existing_code));
  else
    new.profile := new.profile - 'volunteerCode';
  end if;
  return new;
end;
$$;
revoke all on function public.set_volunteer_display_code() from public, anon, authenticated;
create trigger volunteer_display_code before insert or update of status, profile
on public.volunteer_applications for each row execute function public.set_volunteer_display_code();

update public.volunteer_applications set profile = profile where status = 'approved';

commit;
