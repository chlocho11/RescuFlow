import test from 'node:test';
import assert from 'node:assert/strict';
import { createWakeHandler } from './handler.ts';

test('explicit public dispatch key is independent of the platform anon alias', async () => {
  const handler = createWakeHandler({ SUPABASE_ANON_KEY: 'different-platform-alias',
    SOS_AI_PUBLIC_ANON_JWT: 'public-dispatch-jwt' }, async () => {
    throw new Error('Invalid body must not reach network');
  });
  const response = await handler(new Request('https://example.invalid', { method: 'POST',
    headers: { Authorization: 'Bearer public-dispatch-jwt' }, body: '{"invalid":true}' }));
  assert.equal(response.status, 400);
});

const env = {
  SUPABASE_URL: 'https://testproject.supabase.co', SUPABASE_ANON_KEY: 'public-project-key',
  SOS_AI_PUBLIC_ANON_JWT: 'public-project-key',
  SUPABASE_SERVICE_ROLE_KEY: 'PRIVATE-SERVICE', SOS_AI_BUDGET_ID: 'approved-budget',
  SOS_AI_CLOUD_URL: 'https://rescuflow-ai-123.us-central1.run.app',
  SOS_AI_DISPATCH_TOKEN: 'PRIVATE-CLOUD-' + 'x'.repeat(48),
};
const request = (body = '{}', key = env.SUPABASE_ANON_KEY, method = 'POST') =>
  new Request('https://testproject.supabase.co/functions/v1/sos-ai-wake?url=https://evil.invalid', {
    method, headers: { Authorization: `Bearer ${key}` }, ...(method === 'GET' ? {} : { body }),
  });
function fixture(options: { budget?: unknown; jobs?: unknown; cloudStatus?: number; failAt?: number } = {}) {
  const calls: { url: string; init: RequestInit }[] = [];
  const fetcher: typeof fetch = async (url, init) => {
    calls.push({ url: String(url), init: init! });
    if (calls.length === options.failAt) throw new Error('PRIVATE upstream diagnostic');
    if (calls.length === 1) return Response.json(Object.hasOwn(options, 'budget') ? options.budget : { enabled: true, available: true });
    if (calls.length === 2) return Response.json(options.jobs ?? [{ id: 'synthetic-job' }]);
    return Response.json({ state: 'succeeded', private: 'PRIVATE-PROVIDER' }, { status: options.cloudStatus ?? 200 });
  };
  return { calls, handler: createWakeHandler(env, fetcher) };
}

test('forwards only an empty wake with private token confined to configured Cloud Run', async () => {
  const { calls, handler } = fixture();
  const response = await handler(request());
  assert.equal(response.status, 202);
  assert.deepEqual(await response.json(), { state: 'accepted' });
  assert.equal(response.headers.get('access-control-allow-origin'), null);
  assert.equal(calls.length, 3);
  assert.equal(calls[0].url, env.SUPABASE_URL + '/rest/v1/rpc/read_sos_ai_runtime_budget');
  assert.equal(calls[0].init.body, JSON.stringify({ p_budget_id: env.SOS_AI_BUDGET_ID }));
  assert.equal(new Headers(calls[0].init.headers).get('authorization'), 'Bearer PRIVATE-SERVICE');
  const jobs = new URL(calls[1].url);
  assert.equal(jobs.searchParams.get('select'), 'id:job_id');
  assert.equal(jobs.searchParams.get('job_origin'), 'eq.submission');
  assert.equal(jobs.searchParams.get('state'), null);
  const recovery = jobs.searchParams.get('or')!;
  assert.match(recovery, /^\(job_status\.eq\.queued,and\(job_status\.eq\.processing,lease_expires_at\.lte\.[0-9TZ:.\-]+\)\)$/);
  const cutoff = recovery.split('lease_expires_at.lte.')[1].slice(0, -2);
  assert.ok(Number.isFinite(Date.parse(cutoff)));
  assert.ok(Math.abs(Date.now() - Date.parse(cutoff)) < 5000);
  assert.equal(jobs.searchParams.get('limit'), '1');
  assert.equal(calls[2].url, env.SOS_AI_CLOUD_URL + '/internal/process-one');
  assert.equal(calls[2].init.body, '{}');
  assert.equal(new Headers(calls[2].init.headers).get('authorization'), 'Bearer ' + env.SOS_AI_DISPATCH_TOKEN);
  for (const call of calls.slice(0, 2)) assert.ok(!JSON.stringify(call).includes(env.SOS_AI_DISPATCH_TOKEN));
  assert.ok(!JSON.stringify(calls[2]).includes(env.SUPABASE_SERVICE_ROLE_KEY));
  for (const call of calls) { assert.equal(call.init.redirect, 'error'); assert.ok(call.init.signal); }
});

for (const budget of [{ enabled: false, available: true }, { enabled: true, available: false }, {}, null]) {
  test('budget gate prevents queue read and Cloud Run call: ' + JSON.stringify(budget), async () => {
    const { calls, handler } = fixture({ budget });
    assert.equal((await handler(request())).status, 202);
    assert.equal(calls.length, 1);
  });
}
test('empty queue makes no Cloud Run call', async () => {
  const { calls, handler } = fixture({ jobs: [] });
  assert.equal((await handler(request())).status, 202);
  assert.equal(calls.length, 2);
});
test('an expired-processing metadata candidate wakes cleanup without exposing job content', async () => {
  const { calls, handler } = fixture({ jobs: [{ id: 'expired-synthetic-job' }] });
  const response = await handler(request());
  assert.deepEqual(await response.json(), { state: 'accepted' });
  assert.equal(calls.length, 3);
  assert.equal(new URL(calls[1].url).searchParams.get('select'), 'id:job_id');
  assert.equal(calls[2].init.body, '{}');
});
for (const [body, key, method, status] of [
  ['{}', 'wrong', 'POST', 401], ['broken', 'wrong', 'POST', 401],
  ['{}', env.SUPABASE_ANON_KEY, 'GET', 405], ['[]', env.SUPABASE_ANON_KEY, 'POST', 400],
  ['{"url":"https://evil.invalid"}', env.SUPABASE_ANON_KEY, 'POST', 400],
  [' '.repeat(1025), env.SUPABASE_ANON_KEY, 'POST', 413],
] as const) {
  test(`rejects invalid request before fetch: ${status}/${body.slice(0, 10)}`, async () => {
    const { calls, handler } = fixture();
    assert.equal((await handler(request(body, key, method))).status, status);
    assert.equal(calls.length, 0);
  });
}
for (const url of ['http://localhost', 'https://evil.invalid', env.SOS_AI_CLOUD_URL + '/other', env.SOS_AI_CLOUD_URL + '?token=x']) {
  test('rejects unsafe configured destination: ' + url, async () => {
    const handler = createWakeHandler({ ...env, SOS_AI_CLOUD_URL: url }, async () => assert.fail('no fetch'));
    assert.equal((await handler(request())).status, 503);
  });
}
test('Cloud Run HTTP failure returns generic acceptance without retry or upstream content', async () => {
  const { calls, handler } = fixture({ cloudStatus: 500 });
  const response = await handler(request());
  assert.equal(response.status, 202);
  assert.deepEqual(await response.json(), { state: 'accepted' });
  assert.equal(calls.length, 3);
});
for (const failAt of [1, 2, 3]) {
  test('network failure is generic and never retried: ' + failAt, async () => {
    const { calls, handler } = fixture({ failAt });
    const response = await handler(request());
    assert.equal(response.status, 503);
    assert.deepEqual(await response.json(), { state: 'unavailable' });
    assert.equal(calls.length, failAt);
  });
}
test('accepts environment getter and rejects short dispatch configuration', async () => {
  const values: Record<string, string> = { ...env, SOS_AI_DISPATCH_TOKEN: 'short' };
  const getter = { get: (key: string) => values[key] };
  assert.equal((await createWakeHandler(getter, async () => assert.fail('no fetch'))(request())).status, 503);
});
test('environment getter can perform an authorised wake', async () => {
  const values: Record<string, string> = env;
  const response = await createWakeHandler({ get: (key: string) => values[key] }, async () =>
    Response.json({ enabled: false, available: false }))(request());
  assert.equal(response.status, 202);
});
for (const failureAt of [1, 2]) {
  test('database HTTP error stops before Cloud Run without exposing upstream content: ' + failureAt, async () => {
    let calls = 0;
    const handler = createWakeHandler(env, async () => {
      calls++;
      return calls === failureAt ? new Response('PRIVATE-DATABASE', { status: 500 }) :
        Response.json({ enabled: true, available: true });
    });
    const response = await handler(request());
    assert.equal(response.status, 503);
    assert.deepEqual(await response.json(), { state: 'unavailable' });
    assert.equal(calls, failureAt);
  });
}
