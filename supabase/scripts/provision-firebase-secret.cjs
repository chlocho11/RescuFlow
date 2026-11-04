// One-off owner-authorised provisioning. No credential values are printed.
// Requires signed-in Firebase and Supabase CLIs. Restores policy and temporary IAM.
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const cli = require(path.join(process.env.APPDATA, 'npm/node_modules/firebase-tools/lib/auth.js'));
const account = cli.getGlobalDefaultAccount();
const project = 'rescuflow', number = '228422192839', org = '164243675453';
const email = 'supabase-firebase-access@rescuflow.iam.gserviceaccount.com';
if (process.argv[2] !== '--confirm-rescuflow' || account?.user.email !== 'chloecwe1111@gmail.com')
  throw new Error('Explicit project confirmation and expected owner sign-in required');
let accessToken;
async function request(url, method = 'GET', body) {
  if (!accessToken) accessToken = (await cli.getAccessToken(account.tokens.refresh_token, ['https://www.googleapis.com/auth/cloud-platform'])).access_token;
  const response = await fetch(url, { method, headers: { Authorization: `Bearer ${accessToken}`, 'Content-Type': 'application/json', 'X-Goog-User-Project': project },
    ...(body ? { body: JSON.stringify(body) } : {}), signal: AbortSignal.timeout(30000) });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) { const error = new Error(`Cloud API ${response.status}: ${data.error?.message || 'request failed'}`); error.status = response.status; throw error; }
  return data;
}
const iam = `https://cloudresourcemanager.googleapis.com/v1/organizations/${org}`;
const policyRoot = `https://orgpolicy.googleapis.com/v2/projects/${number}/policies`;
const policyUrl = `${policyRoot}/iam.disableServiceAccountKeyCreation`;
const member = `user:${account.user.email}`, role = 'roles/orgpolicy.policyAdmin';
let addedRole = false, changedPolicy = false, originalPolicy, keyName, stored = false, temp;
async function updateRole(add) {
  const policy = await request(`${iam}:getIamPolicy`, 'POST', { options: { requestedPolicyVersion: 3 } });
  const binding = policy.bindings.find(b => b.role === role && !b.condition);
  if (add) {
    if (binding?.members.includes(member)) return;
    if (binding) binding.members.push(member); else policy.bindings.push({ role, members: [member] });
  } else {
    if (!binding) return;
    binding.members = binding.members.filter(value => value !== member);
    policy.bindings = policy.bindings.filter(b => b.members.length);
  }
  await request(`${iam}:setIamPolicy`, 'POST', { policy });
  if (add) addedRole = true;
}
async function main() {
  try {
    await updateRole(true);
    console.log('Temporary policy-management access ready; organisation restrictions unchanged.');
    // IAM propagation is bounded. Never broaden scope if the project exception fails.
    for (let attempt = 0; ; attempt++) {
      try {
        try { originalPolicy = await request(policyUrl); }
        catch (error) { if (error.status !== 404) throw error; }
        const body = { name: `projects/${number}/policies/iam.disableServiceAccountKeyCreation`,
          spec: { ...(originalPolicy?.spec.etag ? { etag: originalPolicy.spec.etag } : {}), rules: [{ enforce: false }] } };
        await request(originalPolicy ? policyUrl : policyRoot, originalPolicy ? 'PATCH' : 'POST', body);
        changedPolicy = true;
        break;
      } catch (error) { if (error.status !== 403 || attempt >= 5) throw error; console.log('Waiting for IAM propagation...'); await new Promise(resolve => setTimeout(resolve, 10000)); }
    }
    console.log('Temporary RescuFlow-only key exception created.');
    let key;
    for (let attempt = 0; ; attempt++) {
      try {
        key = await request(`https://iam.googleapis.com/v1/projects/${project}/serviceAccounts/${email}/keys`, 'POST',
          { privateKeyType: 'TYPE_GOOGLE_CREDENTIALS_FILE', keyAlgorithm: 'KEY_ALG_RSA_2048' });
        keyName = key.name;
        break;
      } catch (error) { if ((error.status !== 400 && error.status !== 403) || attempt >= 20) throw error; console.log('Waiting for project policy propagation...'); await new Promise(resolve => setTimeout(resolve, 15000)); }
    }
    const value = JSON.parse(Buffer.from(key.privateKeyData, 'base64').toString('utf8'));
    if (value.project_id !== project || value.client_email !== email) throw new Error('Unexpected credential identity');
    const json = JSON.stringify(value);
    if (json.includes("'")) throw new Error('Unexpected credential serialization');
    temp = fs.mkdtempSync(path.join(os.tmpdir(), 'rescuflow-secret-'));
    const envFile = path.join(temp, 'credential.env');
    fs.writeFileSync(envFile, `FIREBASE_SERVICE_ACCOUNT='${json}'\n`, { mode: 0o600 });
    const cache = path.join(process.env.LOCALAPPDATA, 'npm-cache/_npx');
    const executable = fs.readdirSync(cache).map(name => path.join(cache, name, 'node_modules/@supabase/cli-windows-x64/bin/supabase.exe')).find(file => fs.existsSync(file));
    if (!executable) throw new Error('Supabase executable unavailable');
    execFileSync(executable, ['secrets', 'set', '--env-file', envFile, '--remote=hakzfybequdjnkczexhy', '--yes'],
      { cwd: path.resolve(__dirname, '../..'), stdio: ['ignore', 'pipe', 'pipe'], timeout: 90000 });
    stored = true;
    console.log('Firebase credential stored in Supabase; no values printed.');
  } finally {
    const cleanupErrors = [];
    try { if (temp) { for (const name of fs.readdirSync(temp)) fs.unlinkSync(path.join(temp, name)); fs.rmdirSync(temp); } }
    catch { cleanupErrors.push('Temporary credential file cleanup failed'); }
    try { if (keyName && !stored) { await request(`https://iam.googleapis.com/v1/${keyName}`, 'DELETE'); console.log('Unused credential revoked after failed secret transfer.'); } }
    catch { cleanupErrors.push('Unused credential revocation failed'); }
    try {
      if (changedPolicy) {
        if (originalPolicy) {
          const current = await request(policyUrl);
          await request(policyUrl, 'PATCH', { name: originalPolicy.name, spec: { ...originalPolicy.spec, etag: current.spec.etag } });
        } else await request(policyUrl, 'DELETE');
        console.log('Original project key-creation policy restored.');
      }
    } catch { cleanupErrors.push('Project policy restoration failed'); }
    try { if (addedRole) { await updateRole(false); console.log('Temporary organisation policy role removed.'); } }
    catch { cleanupErrors.push('Temporary IAM role removal failed'); }
    if (cleanupErrors.length) throw new Error(`Cloud API cleanup: ${cleanupErrors.join('; ')}`);
  }
}
main().catch(error => { console.error(error.message.startsWith('Cloud API') ? error.message : 'Provisioning failed; inspect setup state without printing credentials.'); process.exitCode = 1; });
