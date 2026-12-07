const {test}=require('node:test'); const assert=require('node:assert/strict');
const vm=require('node:vm');const fs=require('node:fs');const path=require('node:path');const crypto=require('node:crypto');
const source=fs.readFileSync(path.join(__dirname,'apply-notification-migrations.cjs'),'utf8');
const first="begin;\ncreate function demo() returns text as $$ select 'safe' $$ language sql;\ncommit;\n";
const second='-- reviewed comment\nbegin;\nselect 1;\ncommit;\n';
function run(existing={}){
 const temporary=new Map(),batches=[],messages=[];const runtime={argv:['node','script','--confirm-rescuflow'],exitCode:0};
 const expected=file=>String(file).includes('202612070001')?first:second;
 const dependencies={
  'node:fs':{readFileSync:expected,writeFileSync:(file,value)=>temporary.set(file,value),mkdtempSync:()=>'/isolated/test',unlinkSync:file=>temporary.delete(file),rmdirSync:()=>{}},
  'node:child_process':{execFileSync:(command,args)=>{
   if(command==='git')return expected(args[1]);
   if(args.includes('--read-only')){const version=args.find(arg=>String(arg).includes('select name,statements')).match(/version='(\d+)'/)[1];return Buffer.from(JSON.stringify({rows:existing[version]?[existing[version]]:[]}));}
   if(args.includes('--file')){batches.push(temporary.get(args[args.indexOf('--file')+1]));return Buffer.from('{}');}
   throw Error('Unexpected subprocess');
  }},'node:crypto':crypto,'node:path':path,'node:os':{tmpdir:()=>'/isolated'},'../supabase/scripts/cloud.cjs':{executable:()=>'/fake/supabase'},
 };
 vm.runInNewContext(source,{require:name=>{assert.ok(name in dependencies);return dependencies[name];},process:runtime,console:{log:value=>messages.push(value),error:value=>messages.push(value)}});
 return{batches,runtime,messages};
}
test('preserves dollar-quoted source in both DDL and atomic migration history',()=>{
 const result=run();assert.equal(result.runtime.exitCode,0);assert.equal(result.batches.length,2);
 assert.ok(result.batches[0].includes('as $$ select'));assert.ok(result.batches[0].includes(`array[$rescuflow_notification_migration$${first}$rescuflow_notification_migration$]`));
 assert.ok(result.batches[1].startsWith('-- reviewed comment\nbegin;'));assert.ok(result.batches.every(sql=>sql.endsWith('commit;\n')));
});
test('skips exact previously recorded migrations and refuses unreviewed history',()=>{
 const matching=run({'202612070001':{name:'app_notifications',statements:[first]}});assert.equal(matching.batches.length,1);assert.equal(matching.runtime.exitCode,0);
 const changed=run({'202612070001':{name:'app_notifications',statements:['unexpected']}});assert.equal(changed.batches.length,0);assert.equal(changed.runtime.exitCode,1);
});
test('repairs only the known first history formatting error and retains its original',()=>{
 const result=run({'202612070001':{name:'app_notifications',statements:[first.replace(/\$\$/g,()=>'$')]},'202612070002':{name:'monitoring_notifications',statements:[second]}});
 assert.equal(result.runtime.exitCode,0);assert.equal(result.batches.length,1);assert.ok(result.batches[0].includes('set statements=statements||array['));assert.ok(result.batches[0].includes(first));
});
