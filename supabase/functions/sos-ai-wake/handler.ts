/** Low-sensitivity wake bridge. Deploy with platform JWT verification enabled.
 * Only the public project anon JWT may appear in pg_net transport tables.
 * Cloud credentials and the service-role key remain inside this Edge runtime.
 */
type Environment = Record<string, string | undefined> | { get(name: string): string | undefined };

function equalHeader(actual: string, expected: string): boolean {
  const a = new TextEncoder().encode(actual), b = new TextEncoder().encode(expected);
  let difference = a.length ^ b.length;
  for (let i = 0; i < Math.max(a.length, b.length); i++) difference |= (a[i] ?? 0) ^ (b[i] ?? 0);
  return difference === 0;
}

export function createWakeHandler(env: Environment, fetcher: typeof fetch = fetch) {
  const get = (name: string) => typeof env.get === 'function' ? env.get(name) :
    (env as Record<string, string | undefined>)[name];
  const reply = (state: string, status: number) => Response.json({ state }, {
    status, headers: { 'Cache-Control': 'no-store' },
  });
  return async (request: Request): Promise<Response> => {
    if (request.method !== 'POST') return reply('method_not_allowed', 405);
    // Pin the exact public JWT used by the database wake. Platform-generated
    // anon aliases can differ from the legacy JWT verified by the gateway.
    const anon = get('SOS_AI_PUBLIC_ANON_JWT');
    if (!anon || !equalHeader(request.headers.get('authorization') ?? '', 'Bearer ' + anon)) {
      return reply('unauthorized', 401);
    }
    try {
      // Authenticate before consuming any untrusted body; stop at 1 KiB.
      const reader = request.body?.getReader();
      const chunks: Uint8Array[] = [];
      let length = 0;
      if (reader) {
        try {
          while (true) {
            const part = await reader.read();
            if (part.done) break;
            length += part.value.byteLength;
            if (length > 1024) {
              await reader.cancel();
              return reply('payload_too_large', 413);
            }
            chunks.push(part.value);
          }
        } finally { reader.releaseLock(); }
      }
      const bytes = new Uint8Array(length);
      let offset = 0;
      for (const chunk of chunks) { bytes.set(chunk, offset); offset += chunk.length; }
      let payload: unknown;
      try { payload = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes)); }
      catch { return reply('invalid_input', 400); }
      if (!payload || typeof payload !== 'object' || Array.isArray(payload) || Object.keys(payload).length !== 0) {
        return reply('invalid_input', 400);
      }

      const supabase = new URL(get('SUPABASE_URL') ?? '');
      const cloud = new URL(get('SOS_AI_CLOUD_URL') ?? '');
      const serviceKey = get('SUPABASE_SERVICE_ROLE_KEY');
      const token = get('SOS_AI_DISPATCH_TOKEN');
      const budgetId = get('SOS_AI_BUDGET_ID');
      const rootOnly = (url: URL) => !url.username && !url.password && !url.port &&
        url.pathname === '/' && !url.search && !url.hash && url.protocol === 'https:';
      if (!rootOnly(supabase) || !/^[a-z0-9]+\.supabase\.co$/.test(supabase.hostname) ||
        !rootOnly(cloud) || !/^[a-z][a-z0-9-]*\.([a-z0-9-]+\.)?run\.app$/.test(cloud.hostname) ||
        !serviceKey || !token || token.length < 48 || token.length > 512 || /\s/.test(token) ||
        !budgetId || !/^[a-z0-9][a-z0-9-]{0,63}$/.test(budgetId)) return reply('unavailable', 503);

      const dbHeaders = { apikey: serviceKey, Authorization: 'Bearer ' + serviceKey, 'Content-Type': 'application/json' };
      const budgetResponse = await fetcher(new URL('/rest/v1/rpc/read_sos_ai_runtime_budget', supabase), {
        method: 'POST', headers: dbHeaders, body: JSON.stringify({ p_budget_id: budgetId }),
        redirect: 'error', signal: AbortSignal.timeout(12000),
      });
      if (!budgetResponse.ok) return reply('unavailable', 503);
      const budget = await budgetResponse.json();
      if (budget?.enabled !== true || budget?.available !== true) return reply('accepted', 202);
      const jobsUrl = new URL('/rest/v1/sos_ai_jobs', supabase);
      jobsUrl.search = new URLSearchParams({
        select: 'id:job_id', job_origin: 'eq.submission', limit: '1',
        // Expired attempts need the trusted worker's uncertainty cleanup;
        // active leases must never create supplementary wake traffic.
        or: `(job_status.eq.queued,and(job_status.eq.processing,lease_expires_at.lte.${new Date().toISOString()}))`,
      }).toString();
      const jobsResponse = await fetcher(jobsUrl, {
        headers: dbHeaders, redirect: 'error', signal: AbortSignal.timeout(12000),
      });
      if (!jobsResponse.ok) return reply('unavailable', 503);
      const jobs = await jobsResponse.json();
      if (!Array.isArray(jobs)) return reply('unavailable', 503);
      if (jobs.length === 0) return reply('accepted', 202);
      // Await the entire work request. No detached work, provider retry or
      // upstream response/queue state is exposed to this public-key caller.
      const result = await fetcher(new URL('/internal/process-one', cloud), {
        method: 'POST', headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
        body: '{}', redirect: 'error', signal: AbortSignal.timeout(90000),
      });
      await result.body?.cancel();
      return reply('accepted', 202);
    } catch {
      // Never log upstream bodies, report data, URLs containing secrets or keys.
      return reply('unavailable', 503);
    }
  };
}
