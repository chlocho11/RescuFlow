begin;
insert into public.volunteer_applications(uid,profile,status,attempt_id,document_paths) values
 ('volunteer-code-a','{"volunteerId":"V-legacy-a"}','approved',gen_random_uuid(),'{}'),
 ('volunteer-code-b','{}','pending',gen_random_uuid(),'{}');
do $$
declare original_code text;
begin
  select profile->>'volunteerCode' into original_code from public.volunteer_applications where uid='volunteer-code-a';
  assert coalesce(original_code, '') ~ '^[0-9]{4}$';
  assert (select profile->>'volunteerId' from public.volunteer_applications where uid='volunteer-code-a') = 'V-legacy-a';
  assert not (select profile ? 'volunteerCode' from public.volunteer_applications where uid='volunteer-code-b');
  update public.volunteer_applications set status='approved' where uid='volunteer-code-b';
  assert (select profile->>'volunteerCode' from public.volunteer_applications where uid='volunteer-code-b') <> original_code;
  update public.volunteer_applications set profile=profile-'volunteerCode' where uid='volunteer-code-a';
  assert (select profile->>'volunteerCode' from public.volunteer_applications where uid='volunteer-code-a') = original_code;
end $$;
rollback;
