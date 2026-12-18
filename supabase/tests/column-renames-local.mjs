import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { originalDatabase } from './column-renames-runtime.mjs';

const db = await originalDatabase();
try {
  const migration = await readFile(new URL('../migrations/202612180001_descriptive_column_names.sql', import.meta.url), 'utf8');
  const mapping = JSON.parse(await readFile(new URL('../column-renames.json', import.meta.url), 'utf8'));
  await db.exec(migration);
  const columns = (await db.query("select table_name,column_name from information_schema.columns where table_schema='public'")).rows;
  for (const [table, changes] of Object.entries(mapping)) {
    for (const [old, renamed] of Object.entries(changes)) {
      assert(columns.some(c => c.table_name === table && c.column_name === renamed), `${table}.${renamed}`);
      assert(!columns.some(c => c.table_name === table && c.column_name === old), `${table}.${old} retired`);
    }
  }
  console.log('PASS exact renamed schema');
} catch (error) {
  console.error('FAIL', error.message, error.code, error.where, error.internalQuery);
  process.exitCode = 1;
} finally { await db.close(); }
