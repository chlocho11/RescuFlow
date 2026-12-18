import { PGlite } from '../../.notification-test-runtime/node_modules/@electric-sql/pglite/dist/index.js';
import { readFile, readdir, writeFile } from 'node:fs/promises';

export async function originalDatabase() {
  const db = new PGlite();
  await db.exec(`
    create role anon; create role authenticated; create role service_role bypassrls;
    create schema auth;
    create function auth.jwt() returns jsonb language sql stable as $$
      select coalesce(nullif(current_setting('request.jwt.claims',true),''),'{}')::jsonb $$;
    grant usage on schema auth to anon,authenticated,service_role;
    grant execute on function auth.jwt() to anon,authenticated,service_role;
    create schema storage;
    create table storage.buckets(id text primary key,name text,public boolean,file_size_limit bigint,allowed_mime_types text[]);
    create table storage.objects(id uuid primary key default gen_random_uuid(),bucket_id text,name text,metadata jsonb);
    alter table storage.objects enable row level security;
    create function storage.foldername(text) returns text[] language sql immutable as $$ select (string_to_array($1,'/'))[1:array_length(string_to_array($1,'/'),1)-1] $$;
    create function storage.filename(text) returns text language sql immutable as $$ select (string_to_array($1,'/'))[array_length(string_to_array($1,'/'),1)] $$;
    create schema realtime;
    create table realtime.messages(extension text);
    create function realtime.topic() returns text language sql stable as $$ select 'admin:live-ops'::text $$;
    create table realtime.sent(payload jsonb,event text,topic text,private boolean);
    create function realtime.send(jsonb,text,text,boolean) returns void language sql as $$ insert into realtime.sent values($1,$2,$3,$4) $$;
  `);
  const files = (await readdir(new URL('../migrations/', import.meta.url))).filter(name => name.endsWith('.sql') && name < '202612180001').sort();
  for (const file of files) {
    try { await db.exec(await readFile(new URL('../migrations/' + file, import.meta.url), 'utf8')); }
    catch (error) { await db.close(); throw new Error(file + ': ' + error.message); }
  }
  return db;
}

if (process.argv.includes('--export')) {
  const db = await originalDatabase();
  try {
    const functions = (await db.query(`select p.oid::regprocedure::text as signature,p.proname,pg_get_functiondef(p.oid) as definition from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' order by p.proname,p.oid`)).rows;
    const triggers = (await db.query(`select c.relname as table_name,p.proname from pg_trigger t join pg_class c on c.oid=t.tgrelid join pg_proc p on p.oid=t.tgfoid where not t.tgisinternal`)).rows;
    const columns = (await db.query(`select table_name,column_name from information_schema.columns where table_schema='public' order by table_name,ordinal_position`)).rows;
    await writeFile(new URL('./column-renames-baseline.json', import.meta.url), JSON.stringify({functions,triggers,columns},null,2));
    console.log('Exported baseline',functions.length,'functions',columns.length,'columns');
  } finally { await db.close(); }
}
