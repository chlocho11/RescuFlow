// Read-only catalog export replayed in a disposable local database. No network.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { originalDatabase } from './column-renames-runtime.mjs';
const filename=process.argv[2];
if(!filename) throw Error('Pass the private read-only hosted catalog export path.');
const hosted=JSON.parse(await readFile(filename,'utf8'));
const db=await originalDatabase();
try {
  // Use the exact deployed routines, not assumed local migration definitions.
  for(const f of hosted.functions) await db.exec(f.definition);
  await db.exec(await readFile(new URL('../migrations/202612180001_descriptive_column_names.sql',import.meta.url),'utf8'));
  for(const name of ['priority_level','priority_reason','priority_order']) {
    const {rows}=await db.query(`select pg_get_functiondef(oid) as definition from pg_proc where pronamespace='public'::regnamespace and proname=$1`,[name]);
    assert(rows[0].definition.includes('$1.sos_id'));
  }
  console.log(JSON.stringify({hostedRoutinesReplayed:hosted.functions.length,renameApplied:true,computedPriorityFieldsUpdated:true}));
}finally{await db.close();}
