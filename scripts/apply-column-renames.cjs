// Approved column-only rollout. Audits by default; no migration-history push.
const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const {execFileSync}=require('node:child_process');
const {createHash}=require('node:crypto');
const {executable}=require('../supabase/scripts/cloud.cjs');
const version='202612180001',name='descriptive_column_names',project='hakzfybequdjnkczexhy';
const cli=executable(),file=`supabase/migrations/${version}_${name}.sql`;
const normalize=s=>s.replace(/\r\n/g,'\n');
function query(sql){return JSON.parse(execFileSync(cli,['db','query','--remote='+project,'--read-only',sql,'--output=json'],{encoding:'utf8',stdio:['ignore','pipe','pipe'],timeout:60000,maxBuffer:8*1024*1024})).rows;}
try {
 const sql=normalize(fs.readFileSync(file,'utf8'));
 if(sql!==normalize(execFileSync('git',['show','HEAD:'+file],{encoding:'utf8',maxBuffer:8*1024*1024})))throw Error('Migration must match committed source.');
 const history=query('select version,name from supabase_migrations.schema_migrations order by version');
 if(history.some(r=>r.version===version))throw Error('Migration already recorded; do not reapply.');
 const mapping=JSON.parse(fs.readFileSync('supabase/column-renames.json','utf8'));
 const columns=query("select table_name,column_name from information_schema.columns where table_schema='public'");
 let renamed=0;
 for(const [table,changes] of Object.entries(mapping)){
  if(!columns.some(c=>c.table_name===table))continue;
  for(const [old,next] of Object.entries(changes)){
   if(!columns.some(c=>c.table_name===table&&c.column_name===old)||columns.some(c=>c.table_name===table&&c.column_name===next))throw Error(`Unexpected column state: ${table}.${old}`);
   renamed++;
  }
 }
 console.log(JSON.stringify({migration:version,sha256:createHash('sha256').update(sql).digest('hex'),columnsToRename:renamed,applied:false}));
 if(process.argv[2]!=='--confirm-rescuflow')process.exit(0);
 const reverse=Object.fromEntries(Object.entries(mapping).map(([table,changes])=>[table,Object.fromEntries(Object.entries(changes).map(([a,b])=>[b,a]))]));
 const snapshot=`
 create temp table rename_preservation(table_name text primary key,row_count bigint,row_hash text,column_shape jsonb);
 create temp table rename_catalog as
 select 'constraints' as kind,jsonb_agg(to_jsonb(c) order by c.oid) as data from pg_constraint c where connamespace='public'::regnamespace
 union all select 'policies',jsonb_agg(to_jsonb(p) order by p.oid) from pg_policy p
 union all select 'permissions',jsonb_agg(jsonb_build_array(c.oid,c.relacl,c.relrowsecurity,c.relforcerowsecurity) order by c.oid) from pg_class c where relnamespace='public'::regnamespace
 union all select 'routines',jsonb_agg(jsonb_build_array(p.oid,p.proacl,p.prosecdef,p.proconfig,p.proargnames,p.proargtypes::text,p.prorettype) order by p.oid) from pg_proc p where pronamespace='public'::regnamespace;
 do $audit$ declare t record; total bigint; digest text; shape jsonb; begin
  for t in select tablename from pg_tables where schemaname='public' order by tablename loop
   execute format('lock table public.%I in share row exclusive mode',t.tablename);
   execute format('select count(*),md5(coalesce(string_agg(md5(to_jsonb(r)::text),'''' order by md5(to_jsonb(r)::text)),'''')) from public.%I r',t.tablename) into total,digest;
   select jsonb_agg(jsonb_build_array(attnum,atttypid,atttypmod,attnotnull,attidentity,attgenerated,attacl,pg_get_expr(d.adbin,d.adrelid)) order by attnum) into shape from pg_attribute a left join pg_attrdef d on d.adrelid=a.attrelid and d.adnum=a.attnum where a.attrelid=format('public.%I',t.tablename)::regclass and a.attnum>0 and not a.attisdropped;
   insert into rename_preservation values(t.tablename,total,digest,shape);
  end loop;
 end $audit$;
 `;
 const verify=`
 do $audit$ declare t record; total bigint; digest text; shape jsonb; reverse_names jsonb:=$mapping$${JSON.stringify(reverse)}$mapping$::jsonb; begin
  for t in select * from rename_preservation order by table_name loop
   execute format('select count(*),md5(coalesce(string_agg(md5(data::text),'''' order by md5(data::text)),'''')) from (select (select jsonb_object_agg(coalesce($1->>key,key),value) from jsonb_each(to_jsonb(r))) data from public.%I r) normalized',t.table_name) into total,digest using coalesce(reverse_names->t.table_name,'{}');
   if total<>t.row_count or digest<>t.row_hash then raise exception 'Row preservation failed for %',t.table_name; end if;
   select jsonb_agg(jsonb_build_array(attnum,atttypid,atttypmod,attnotnull,attidentity,attgenerated,attacl,pg_get_expr(d.adbin,d.adrelid)) order by attnum) into shape from pg_attribute a left join pg_attrdef d on d.adrelid=a.attrelid and d.adnum=a.attnum where a.attrelid=format('public.%I',t.table_name)::regclass and a.attnum>0 and not a.attisdropped;
   if shape is distinct from t.column_shape then raise exception 'Column metadata changed for %',t.table_name; end if;
  end loop;
  if exists(select 1 from rename_catalog before full join (
   select 'constraints' as kind,jsonb_agg(to_jsonb(c) order by c.oid) as data from pg_constraint c where connamespace='public'::regnamespace
   union all select 'policies',jsonb_agg(to_jsonb(p) order by p.oid) from pg_policy p
   union all select 'permissions',jsonb_agg(jsonb_build_array(c.oid,c.relacl,c.relrowsecurity,c.relforcerowsecurity) order by c.oid) from pg_class c where relnamespace='public'::regnamespace
   union all select 'routines',jsonb_agg(jsonb_build_array(p.oid,p.proacl,p.prosecdef,p.proconfig,p.proargnames,p.proargtypes::text,p.prorettype) order by p.oid) from pg_proc p where pronamespace='public'::regnamespace
  ) after using(kind) where before.data is distinct from after.data) then raise exception 'Constraints, policies, grants or routine contracts changed'; end if;
 end $audit$;
 `;
 const batch="begin; set local lock_timeout='5s'; set local statement_timeout='90s';\n"+snapshot+sql.replace(/^begin;/i,'').replace(/commit;\s*$/i,'')+verify+`\ninsert into supabase_migrations.schema_migrations(version,name,statements) values('${version}','${name}',array[$source$${sql}$source$]);\ncommit;`;
 const directory=fs.mkdtempSync(path.join(os.tmpdir(),'rescuflow-column-rollout-')),batchFile=path.join(directory,'migration.sql');
 try{fs.writeFileSync(batchFile,batch);execFileSync(cli,['db','query','--remote='+project,'--file',batchFile,'--yes'],{stdio:['ignore','pipe','pipe'],timeout:120000,maxBuffer:8*1024*1024});}
 finally{fs.unlinkSync(batchFile);fs.rmdirSync(directory);}
 const after=query('select version,name from supabase_migrations.schema_migrations order by version');
 if(after.length!==history.length+1||history.some(b=>!after.some(a=>a.version===b.version&&a.name===b.name)))throw Error('Unexpected migration history.');
 console.log(JSON.stringify({applied:true,version,columnsRenamed:renamed,allStoredRowsVerifiedInsideTransaction:true,typesDefaultsConstraintsRlsGrantsAndRpcContractsPreserved:true,unrelatedMigrationHistoryPreserved:true}));
}catch(error){console.error(error.message);if(error.stderr)console.error(error.stderr.toString().slice(-2500));process.exitCode=1;}
