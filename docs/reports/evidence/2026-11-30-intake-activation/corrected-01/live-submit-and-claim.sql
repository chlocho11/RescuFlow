begin;
do $guard$ begin
  perform 1 from public.sos_ai_submission_settings where singleton for update;
  if (select enabled from public.sos_ai_submission_settings where singleton) then raise exception 'Intake must initially be paused'; end if;
  if exists(select 1 from public.sos_ai_jobs where origin='submission' and state in ('queued','processing')) then raise exception 'Existing intake work requires separate review'; end if;
end $guard$;
update public.sos_ai_submission_settings set enabled=true where singleton;
set local role authenticated;
select set_config('request.jwt.claims',$claims${"sub": "TEST-ONLY-LIVE-INTAKE-2c1311a3-0ad2-45c4-9598-68f42e0f8c44", "aud": "rescuflow", "iss": "https://securetoken.google.com/rescuflow", "email_verified": true}$claims$,true);
select public.submit_citizen_sos('TEST-ONLY-LIVE-INTAKE-2c1311a3-0ad2-45c4-9598-68f42e0f8c44','6705fad1-34e9-4f82-9cf7-6b0b9f5a3680',$original${"description": "TEST ONLY - Tolng, kami 4 org trperang dlm rumah. Air smpai lutut. One kid with us.", "people": 4, "emergency": "Trapped by floodwater", "waterLevel": "Knee to waist", "extraHelp": ["Child"], "reportedUrgency": null, "location": {"address": "TEST ONLY live automatic-intake check \u2014 synthetic Klang location", "confirmed": true, "point": {"lat": 3.041582, "lng": 101.442338}}}$original$::jsonb) as receipt;
reset role;
select public.claim_saved_sos_ai_job() as claimed;
commit;