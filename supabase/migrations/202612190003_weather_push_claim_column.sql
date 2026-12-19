begin;
-- Preserve the queue contract/security; fix only its renamed CTE column reference.
do $repair$
declare routine regprocedure := to_regprocedure('public.claim_citizen_weather_push_batch()'); source text; definition text;
begin
 if routine is null then raise exception 'Weather push claim missing'; end if;
 select prosrc into source from pg_proc where oid=routine;
 if md5(source) <> 'cfcfb8244c7818ce882be4ff601fc2bc' then raise exception 'Unexpected weather push claim revision'; end if;
 definition:=pg_get_functiondef(routine);
 execute replace(definition,'from due where d.weather_delivery_id=due.id','from due where d.weather_delivery_id=due.weather_delivery_id');
end $repair$;
commit;
