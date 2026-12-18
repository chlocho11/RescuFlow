// Disposable PostgreSQL only. No network, provider calls or hosted writes.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { originalDatabase } from './column-renames-runtime.mjs';

const read = name => readFile(new URL(name, import.meta.url), 'utf8');
const mapping = JSON.parse(await read('../column-renames.json'));
const cases = JSON.parse(await read('./column-renames-cases.json'));
const migration = await read('../migrations/202612180001_descriptive_column_names.sql');
const db = await originalDatabase();
const baseline = new Map();
const knownBaselineFailures = new Set(['citizen_sos_missions.sql','local_flood_risk.sql','monitoring_notifications.sql','monitoring_publish_pps.sql','volunteer_approval.sql','weather_push.sql']);
const stable = value => JSON.stringify(value, Object.keys(value).sort());
async function snapshot() {
  const tables = (await db.query("select tablename from pg_tables where schemaname='public' order by tablename")).rows;
  const rows = {};
  for (const { tablename } of tables) rows[tablename] = (await db.query(`select to_jsonb(t) as data from public."${tablename}" t`)).rows.map(r => r.data);
  const columns = (await db.query("select table_name,column_name,ordinal_position,data_type,udt_name,is_nullable,column_default from information_schema.columns where table_schema='public' order by table_name,ordinal_position")).rows;
  const rules = (await db.query(`select 'constraint' as kind,conrelid::text as relation,conname as name,contype::text as type,conkey::text as keys,confkey::text as foreign_keys,confrelid::text as foreign_relation,confupdtype::text as update_rule,confdeltype::text as delete_rule from pg_constraint where connamespace='public'::regnamespace order by conrelid,conname`)).rows;
  const policies = (await db.query("select polrelid::text,polname,polcmd,polpermissive,polroles::text,polqual::text,polwithcheck::text from pg_policy order by polrelid,polname")).rows;
  const permissions = (await db.query("select c.oid::text,c.relrowsecurity,c.relacl::text from pg_class c join pg_namespace n on n.oid=c.relnamespace where n.nspname='public' order by c.oid")).rows;
  const routines = (await db.query("select oid::text,proacl::text,prosecdef,proconfig from pg_proc where pronamespace='public'::regnamespace order by oid")).rows;
  return {rows,columns,rules,policies,permissions,routines};
}
try {
  for (const c of cases) {
    try { await db.exec(await read('./'+c.name)); baseline.set(c.name,{pass:true}); }
    catch(e) {
      await db.exec('rollback;reset role;');
      assert(knownBaselineFailures.has(c.name), `Unexpected baseline failure ${c.name}: ${e.message}`);
      baseline.set(c.name,{pass:false,error:e.message});
    }
  }
  // Keep a real synthetic SOS, assignment, assessment, and notifications during
  // the rename, rather than checking an empty database only.
  await db.exec((await read('./sos_ai_preparation.sql')).replace(/rollback;\s*$/i,''));
  await db.exec('reset role;');
  const before = await snapshot();
  await db.exec(migration.replace(/^begin;/i,'').replace(/commit;\s*$/i,''));
  const after = await snapshot();
  const renamedRows = Object.fromEntries(Object.entries(before.rows).map(([table,rows]) => [table, rows.map(row => Object.fromEntries(Object.entries(row).map(([key,value]) => [mapping[table]?.[key] ?? key,value])))]));
  for (const [table,rows] of Object.entries(renamedRows)) assert.deepEqual(after.rows[table].map(stable).sort(),rows.map(stable).sort(),`${table}: values preserved`);
  assert.deepEqual(after.columns,before.columns.map(c=>({...c,column_name:mapping[c.table_name]?.[c.column_name]??c.column_name})), 'column types/defaults/nullability preserved');
  for (const part of ['rules','policies','permissions','routines']) assert.deepEqual(after[part],before[part],`${part} preserved`);
  await db.exec('rollback;reset role;');
  await db.exec(migration);
  let passed=0;
  for (const c of cases) {
    const original = baseline.get(c.name);
    try { await db.exec(c.sql); assert(original.pass,`${c.name}: unexpectedly changed baseline`); passed++; }
    catch(e) {
      await db.exec('rollback;reset role;');
      assert(!original.pass && e.message===original.error,`${c.name}: regression: ${e.message}`);
    }
  }
  console.log(JSON.stringify({workflowSuitesPassed:passed,unchangedBaselineFailures:cases.length-passed,syntheticDataPreserved:true,typesDefaultsConstraintsRlsGrantsPreserved:true}));
} finally { await db.close(); }
