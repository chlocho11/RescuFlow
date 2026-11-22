"""Local Docker-only chat transaction checks. Commits synthetic fixtures; always cleans up.

Run: python supabase/tests/sos_communication_concurrency.py
No hosted credentials or network endpoints are accepted.
"""
import json
import subprocess
import time
import uuid

DOCKER = r'C:/Users/chloe/AppData/Local/Programs/DockerDesktop/resources/bin/docker.exe'
COMMAND = [DOCKER, 'exec', '-i', 'supabase_db_RescuFlow', 'psql', '-X', '-qAt',
           '-v', 'ON_ERROR_STOP=1', '-U', 'postgres', '-d', 'postgres']
reference = str(uuid.uuid4())
client = str(uuid.uuid4())
citizen = 'TEST-ONLY-chat-' + uuid.uuid4().hex
volunteer = 'TEST-ONLY-chat-' + uuid.uuid4().hex
tag = 'chat_test_' + uuid.uuid4().hex


def sql(query):
    result = subprocess.run(COMMAND, input=query, text=True, capture_output=True, timeout=20)
    if result.returncode:
        raise RuntimeError(result.stderr)
    return result.stdout.strip()


def auth(actor):
    claims = json.dumps(dict(sub=actor, aud='rescuflow',
        iss='https://securetoken.google.com/rescuflow', email_verified=True))
    return f"set local role authenticated; set local request.jwt.claims='{claims}';"


def send(body='TEST ONLY concurrent message'):
    return f"select public.send_sos_message('{reference}','{client}','{body}');"


def race(first, second):
    # Wait until the first session holds its locks, rather than guessing startup timing.
    process = subprocess.Popen(COMMAND, stdin=subprocess.PIPE, stdout=subprocess.PIPE,
                               stderr=subprocess.PIPE, text=True)
    process.stdin.write(f"set application_name='{tag}'; begin; {first} select pg_sleep(2); commit;")
    process.stdin.close()
    try:
        deadline = time.monotonic() + 10
        while sql(f"select count(*) from pg_stat_activity where application_name='{tag}' and wait_event='PgSleep';") != '1':
            if time.monotonic() > deadline:
                raise RuntimeError('First transaction did not reach lock-held checkpoint')
            time.sleep(0.05)
        started = time.monotonic()
        output = sql('begin; set local statement_timeout=10000; ' + second + ' commit;')
        assert time.monotonic() - started > 0.5, 'Second transaction did not wait for first lock'
        process.wait(timeout=10)
        assert process.returncode == 0, process.stderr.read()
        return output
    finally:
        if process.poll() is None:
            process.kill()
            process.wait()


try:
    sql(f"""begin;
      insert into public.volunteer_applications(uid,profile,status,attempt_id,document_paths)
        values('{volunteer}','{{"fullName":"TEST ONLY Volunteer"}}','approved',gen_random_uuid(),'{{}}');
      insert into public.citizen_sos_requests(reference,uid,submission_key,status,original)
        values('{reference}','{citizen}',gen_random_uuid(),'assistance_in_progress','{{"testOnly":true}}');
      insert into public.sos_mission_assignments(reference,volunteer_uid,assigned_at)
        values('{reference}','{volunteer}',now()); commit;""")
    output = race(auth(citizen) + send(), auth(citizen) + send())
    assert json.loads(output)['text'] == 'TEST ONLY concurrent message'
    assert sql(f"select count(*) from public.sos_messages where reference='{reference}';") == '1'
    print('PASS: simultaneous same-client-ID retries return one durable message')

    client = str(uuid.uuid4())
    race(auth(citizen) + send(), auth(volunteer) +
         f"select public.update_sos_mission_progress('{reference}','completed');")
    assert sql(f"select status from public.citizen_sos_requests where reference='{reference}';") == 'completed'
    assert sql(f"select count(*) from public.sos_messages where reference='{reference}';") == '2'
    print('PASS: send locks first, completion waits; message commits before completion')

    sql(f"update public.citizen_sos_requests set status='assistance_in_progress' where reference='{reference}';")
    client = str(uuid.uuid4())
    denied = f"""do $$ begin begin perform public.send_sos_message('{reference}','{client}','TEST ONLY late');
      raise exception 'Late send incorrectly succeeded'; exception when sqlstate 'PT409' then null; end; end $$;"""
    race(auth(volunteer) + f"select public.update_sos_mission_progress('{reference}','completed');",
         auth(citizen) + denied)
    assert sql(f"select count(*) from public.sos_messages where reference='{reference}';") == '2'
    print('PASS: completion locks first, send waits then rejects without inserting')

    sql(f"update public.citizen_sos_requests set status='assigned' where reference='{reference}';")
    race(f"update public.volunteer_applications set status='rejected' where uid='{volunteer}';",
         auth(citizen) + denied)
    assert sql(f"select count(*) from public.sos_messages where reference='{reference}';") == '2'
    print('PASS: approval revocation locks first, citizen send waits then rejects')
finally:
    sql(f"""begin; delete from public.citizen_sos_requests where reference='{reference}' and uid='{citizen}';
      delete from public.volunteer_applications where uid='{volunteer}'; commit;""")
    assert sql(f"select count(*) from public.citizen_sos_requests where reference='{reference}';") == '0'
    assert sql(f"select count(*) from public.sos_messages where reference='{reference}';") == '0'
    assert sql(f"select count(*) from public.volunteer_applications where uid='{volunteer}';") == '0'
    print('PASS: all owned TEST ONLY fixtures removed')
