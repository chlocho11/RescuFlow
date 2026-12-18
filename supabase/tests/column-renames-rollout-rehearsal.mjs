// Exercise the exact operator batch in local PostgreSQL without networking.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import path from 'node:path';
import {createRequire} from 'node:module';
import {originalDatabase} from './column-renames-runtime.mjs';
const require=createRequire(import.meta.url),db=await originalDatabase();
try {
 const columns=(await db.query("select table_name,column_name from information_schema.columns where table_schema='public'")).rows;
 const migration=fs.readFileSync('supabase/migrations/202612180001_descriptive_column_names.sql','utf8');
 const virtualFiles=new Map();let batch='',historyReads=0;
 const fakeFs={...fs,mkdtempSync:()=>path.resolve('.notification-test-runtime/virtual-rollout'),writeFileSync:(file,content)=>virtualFiles.set(file,content),unlinkSync:()=>{},rmdirSync:()=>{}};
 const fakeExec=(command,args)=>{
  if(command==='git')return migration;
  if(args.includes('--file')){batch=virtualFiles.get(args[args.indexOf('--file')+1]);return '';}
  const sql=args.find(a=>typeof a==='string'&&a.startsWith('select '));
  if(sql?.includes('information_schema.columns'))return JSON.stringify({rows:columns});
  if(sql?.includes('schema_migrations'))return JSON.stringify({rows:++historyReads===1?[]:[{version:'202612180001',name:'descriptive_column_names'}]});
  throw Error('Unexpected operator call');
 };
 let exitCode=0;
 vm.runInNewContext(fs.readFileSync('scripts/apply-column-renames.cjs','utf8'),{
  require:name=>name==='node:fs'?fakeFs:name==='node:child_process'?{execFileSync:fakeExec}:name.endsWith('/cloud.cjs')?{executable:()=> 'fake-cli'}:require(name),
  console:{log:()=>{},error:()=>{}},process:{argv:['node','test','--confirm-rescuflow'],exit:()=>{throw Error('Unexpected exit')},set exitCode(v){exitCode=v;}},Buffer,
 });
 assert.equal(exitCode,0);assert(batch);
 await db.exec('create schema supabase_migrations; create table supabase_migrations.schema_migrations(version text primary key,name text,statements text[]);');
 await db.exec(fs.readFileSync('supabase/tests/sos_ai_preparation.sql','utf8').replace(/rollback;\s*$/i,''));
 await db.exec('reset role;commit;');
 await db.exec(batch);
 assert.equal((await db.query('select count(*)::int as n from supabase_migrations.schema_migrations')).rows[0].n,1);
 console.log('PASS exact atomic rollout batch, synthetic rows, catalog invariants and migration history');
}catch(e){console.error(e.message,e.where,e.internalQuery);process.exitCode=1;}
finally{await db.close();}
