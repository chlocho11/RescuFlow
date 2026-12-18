// Generate two explicitly synthetic cases; execution is a separately authorised CLI SQL step.
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const root = path.resolve(__dirname, '..');
const folder = path.join(root, 'docs/reports/evidence/2026-11-30-hosted-ai-application');
const manifestPath = path.join(folder, 'test-manifest.json');
if (fs.existsSync(manifestPath)) throw Error('Acceptance manifest already exists; inspect rather than duplicate cases');
const fixture = JSON.parse(fs.readFileSync(path.join(root, 'dev-mocks/coverage-synthetic-review.json'), 'utf8'));
const now = new Date();
const shift = now.getTime() - Date.parse(fixture.assessment.evidence_bundle.checks[0].coverage.checked_at);
function fresh(value) {
  if (typeof value === 'string') return value.replace(/2026-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d+)?(?:Z|\+00:00)/g, t => new Date(Date.parse(t) + shift).toISOString());
  if (Array.isArray(value)) return value.map(fresh);
  if (value && typeof value === 'object') return Object.fromEntries(Object.entries(value).map(([k,v])=>[k,fresh(v)]));
  return value;
}
const manifest = { created_at: now.toISOString(), uid: 'TEST-ONLY-HOSTED-AI-20261130', cases: [] };
const sql = ['begin;', "set local lock_timeout='5s';", "set local statement_timeout='30s';"];
const jsonSql = value => `$test_json$${JSON.stringify(value)}$test_json$::jsonb`;
for (const coverage of [75, 0]) {
  const reference = crypto.randomUUID();
  const original = structuredClone(fixture.original);
  original.location.address = `TEST ONLY ${coverage}% evidence — synthetic Klang location`;
  const bundle = fresh(fixture.assessment.evidence_bundle);
  const assessment = structuredClone(fixture.assessment.assessment);
  const label = 'TEST ONLY controlled saved assessment. No provider request or real monitoring data.';
  bundle.limitations = [label];
  assessment.limitations = [label];
  if (coverage === 0) {
    bundle.items = [];
    bundle.checks = bundle.checks.map(check => ({ kind: check.kind, status: 'unavailable',
      detail: 'TEST ONLY no monitoring evidence supplied.', sources: [],
      coverage: { usable: false, reason: 'TEST ONLY missing evidence.', checked_at: now.toISOString(), valid_until: now.toISOString(), sources: [] } }));
    assessment.context_assessment = [];
    assessment.resource_recommendations = [];
  }
  const result = { assessment, evidence_bundle: bundle, provenance: {
    ...fixture.assessment.provenance, model: 'controlled-fixture-no-provider-call', generated_at: now.toISOString(),
    duration_ms: 0, evidence_ids: bundle.items.map(x=>x.id), token_usage: {input_tokens:0,output_tokens:0,total_tokens:0},
  } };
  manifest.cases.push({reference, coverage, expected_priority:'high'});
  sql.push(`insert into public.citizen_sos_requests(sos_id,citizen_firebase_uid,submission_key,original_report_data) values('${reference}','${manifest.uid}','${crypto.randomUUID()}',${jsonSql(original)});`);
  sql.push(`do $seed$ declare job uuid; claim jsonb; outcome jsonb; begin
    job := public.enqueue_sos_ai('${reference}',${jsonSql(bundle)});
    claim := public.claim_sos_ai_job(array['${reference}'::uuid]);
    if (claim->>'id')::uuid is distinct from job then raise exception 'Synthetic job mismatch'; end if;
    outcome := public.finish_sos_ai_job(job,(claim->>'lease_token')::uuid,${jsonSql(result)});
    if outcome->>'state' <> 'succeeded' then raise exception 'Synthetic assessment not saved'; end if;
  end $seed$;`);
}
sql.push('commit;');
fs.writeFileSync(manifestPath, JSON.stringify(manifest,null,2));
fs.writeFileSync(path.join(folder,'seed-synthetic.sql'),sql.join('\n'));
console.log(JSON.stringify(manifest,null,2));
