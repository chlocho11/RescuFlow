// Prints counts only; never prints profile data or file names.
const path = require('node:path');
const cli = require(path.join(process.env.APPDATA, 'npm/node_modules/firebase-tools/lib/auth.js'));
async function main() {
  const account = cli.getGlobalDefaultAccount();
  const { access_token } = await cli.getAccessToken(account.tokens.refresh_token, ['https://www.googleapis.com/auth/cloud-platform']);
  const headers = { Authorization: `Bearer ${access_token}`, 'Content-Type': 'application/json' };
  for (const collection of ['citizenProfiles', 'volunteerApplications']) {
    const response = await fetch('https://firestore.googleapis.com/v1/projects/rescuflow/databases/(default)/documents:runAggregationQuery', { method: 'POST', headers,
      body: JSON.stringify({ structuredAggregationQuery: { structuredQuery: { from: [{ collectionId: collection }] }, aggregations: [{ alias: 'count', count: {} }] } }), signal: AbortSignal.timeout(30000) });
    if (!response.ok) throw new Error(`Inventory failed ${response.status}`);
    const result = await response.json(); console.log(`${collection}: ${result[0]?.result?.aggregateFields?.count?.integerValue || 0} records`);
  }
  let total = 0, bytes = 0, token;
  do {
    const url = new URL('https://storage.googleapis.com/storage/v1/b/rescuflow.firebasestorage.app/o');
    url.searchParams.set('fields', 'items(size),nextPageToken');
    if (token) url.searchParams.set('pageToken', token);
    const response = await fetch(url, { headers, signal: AbortSignal.timeout(30000) });
    if (!response.ok) throw new Error(`Storage inventory failed ${response.status}`);
    const result = await response.json(); total += result.items?.length || 0;
    for (const item of result.items || []) bytes += Number(item.size);
    token = result.nextPageToken;
  } while (token);
  console.log(`Firebase upload bucket: ${total} objects, ${bytes} bytes`);
}
main().catch(error => { console.error(error.message); process.exitCode = 1; });
