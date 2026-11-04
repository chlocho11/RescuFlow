// Explicit live smoke check. Creates only disposable smoke-* accounts and removes
// their records/files in finally. Never prints credentials or uses existing users.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import path from 'node:path';
import { initializeApp as adminApp, deleteApp as deleteAdminApp } from 'firebase-admin/app';
import { getAuth as adminAuth } from 'firebase-admin/auth';
import { initializeApp, deleteApp } from 'firebase/app';
import { getAuth, signInWithEmailAndPassword } from 'firebase/auth';
import { getFirestore, doc, getDocFromServer, setDoc } from 'firebase/firestore';
import { getStorage, ref, uploadBytes, getBytes, deleteObject } from 'firebase/storage';
import { getFunctions, httpsCallable } from 'firebase/functions';

if (process.argv[2] !== '--project=rescuflow') throw new Error('Explicit live project argument required');
if (Object.keys(process.env).some(key => key.endsWith('EMULATOR_HOST'))) throw new Error('Unexpected emulator environment');
const require = createRequire(import.meta.url);
const cli = require(path.join(process.env.APPDATA, 'npm/node_modules/firebase-tools/lib/auth.js'));
const account = cli.getGlobalDefaultAccount();
if (!account) throw new Error('Firebase CLI sign-in required');
const credential = { async getAccessToken() {
  const token = await cli.getAccessToken(account.tokens.refresh_token, ['https://www.googleapis.com/auth/cloud-platform']);
  return { access_token: token.access_token, expires_in: 3600 };
} };
const projectId = 'rescuflow';
const storageBucket = 'rescuflow.firebasestorage.app';
const admin = adminApp({ projectId, storageBucket, credential }, 'live-registration-smoke');
const fixtures = [];
for (const arg of process.argv.filter(arg => arg.startsWith('--uid='))) {
  const uid = arg.slice(6);
  if (!/^smoke-[0-9a-f-]{36}$/.test(uid)) throw new Error('Only disposable smoke UIDs may be cleaned');
  fixtures.push({ uid });
}
async function adminRequest(url, method = 'GET') {
  const { access_token } = await credential.getAccessToken();
  const response = await fetch(url, { method, headers: { Authorization: `Bearer ${access_token}` } });
  if (!response.ok && response.status !== 404) throw new Error(`Cleanup API ${response.status}`);
  return response.status === 404 || method === 'DELETE' ? {} : response.json();
}
const password = `Smoke-${crypto.randomUUID()}!`;
async function fixture() {
  const uid = `smoke-${crypto.randomUUID()}`;
  const email = `${uid}@example.test`;
  await adminAuth(admin).createUser({ uid, email, password, emailVerified: true });
  fixtures.push({ uid });
  const app = initializeApp({ projectId, storageBucket, apiKey: 'AIzaSyAd-ca8ZLqPBaig4U-KDvkumUCCI_yItn4' }, uid);
  fixtures.at(-1).app = app;
  await signInWithEmailAndPassword(getAuth(app), email, password);
  return { uid, db: getFirestore(app), storage: getStorage(app), call: name => httpsCallable(getFunctions(app, 'asia-southeast1'), name) };
}
try {
  if (!process.argv.includes('--cleanup-only')) {
  const owner = await fixture();
  const other = await fixture();
  const profile = { fullName: 'Disposable Live Smoke Test', phone: '0123456789', icNumber: '000101010001', expectedUid: owner.uid };
  await owner.call('submitCitizenProfile')(profile);
  const citizen = doc(owner.db, 'citizenProfiles', owner.uid);
  assert.equal((await getDocFromServer(citizen)).data().fullName, profile.fullName);
  await assert.rejects(getDocFromServer(doc(other.db, 'citizenProfiles', owner.uid)));
  await assert.rejects(setDoc(citizen, { status: 'approved' }));
  console.log('PASS live Citizen save/reload, private reads and client-write denial');
  const attemptId = crypto.randomUUID();
  const pdf = Buffer.from('%PDF-1.7\nDisposable live smoke fixture. No personal information.');
  const identity = ref(owner.storage, `volunteerDocuments/${owner.uid}/${attemptId}/identity`);
  await uploadBytes(identity, pdf, { contentType: 'application/pdf' });
  await assert.rejects(uploadBytes(identity, Buffer.from('%PDF-1.7\nChanged fixture'), { contentType: 'application/pdf' }));
  await uploadBytes(ref(owner.storage, `volunteerDocuments/${owner.uid}/${attemptId}/certificate`), pdf, { contentType: 'application/pdf' });
  const application = { ...profile, contactEmail: 'fixture@example.test', organisation: '', attemptId };
  assert.equal((await owner.call('submitVolunteerApplication')(application)).data.status, 'pending');
  const saved = (await getDocFromServer(doc(owner.db, 'volunteerApplications', owner.uid))).data();
  assert.equal(saved.status, 'pending');
  const submitted = ref(owner.storage, saved.documentPaths.identity);
  assert.ok((await getBytes(submitted)).byteLength > 0);
  await assert.rejects(getBytes(ref(other.storage, submitted.fullPath)));
  await assert.rejects(deleteObject(submitted));
  assert.equal((await owner.call('submitVolunteerApplication')(application)).data.status, 'pending');
  await owner.call('discardVolunteerUploadAttempt')({ expectedUid: owner.uid, attemptId });
  assert.ok((await getBytes(submitted)).byteLength > 0);
  console.log('PASS live Volunteer upload/finalisation/reload, pending status, immutable private documents and retry');
  }
} finally {
  let cleanupFailed = false;
  for (const { uid, app } of fixtures) {
    try {
      assert.ok(uid.startsWith('smoke-'));
      for (const prefix of ['volunteerDocuments', 'submittedVolunteerDocuments']) {
        const listing = await adminRequest(`https://storage.googleapis.com/storage/v1/b/${storageBucket}/o?prefix=${encodeURIComponent(`${prefix}/${uid}/`)}`);
        for (const object of listing.items || [])
          await adminRequest(`https://storage.googleapis.com/storage/v1/b/${storageBucket}/o/${encodeURIComponent(object.name)}`, 'DELETE');
      }
      for (const collection of ['citizenProfiles', 'volunteerApplications', 'registrationLocks'])
        await adminRequest(`https://firestore.googleapis.com/v1/projects/${projectId}/databases/(default)/documents/${collection}/${uid}`, 'DELETE');
      await adminAuth(admin).deleteUser(uid);
      if (app) await deleteApp(app);
    } catch (error) { cleanupFailed = true; console.error(`CLEANUP FAILED for disposable UID ${uid}: ${error.message}`); }
  }
  if (cleanupFailed) process.exitCode = 1;
  else console.log('Disposable live test accounts, records and files removed');
  await deleteAdminApp(admin);
}
