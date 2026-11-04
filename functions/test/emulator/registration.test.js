import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { initializeApp as adminApp } from 'firebase-admin/app';
import { getAuth as adminAuth } from 'firebase-admin/auth';
import { initializeApp, deleteApp } from 'firebase/app';
import { getAuth, connectAuthEmulator, createUserWithEmailAndPassword, reload } from 'firebase/auth';
import { getFirestore, connectFirestoreEmulator, doc, getDoc, setDoc } from 'firebase/firestore';
import { getStorage, connectStorageEmulator, ref, uploadBytes, getBytes, deleteObject } from 'firebase/storage';
import { getFunctions, connectFunctionsEmulator, httpsCallable } from 'firebase/functions';

for (const key of ['FIRESTORE_EMULATOR_HOST', 'FIREBASE_AUTH_EMULATOR_HOST', 'FIREBASE_STORAGE_EMULATOR_HOST']) {
  if (!process.env[key]?.startsWith('127.0.0.1:')) throw new Error(`Refusing non-emulator test: ${key}`);
}
const projectId = 'demo-rescuflow';
const admin = adminApp({ projectId }, 'registration-integration');
const apps = [];
async function account(verified = true) {
  const app = initializeApp({ projectId, apiKey: 'demo-key', storageBucket: 'rescuflow.firebasestorage.app' }, crypto.randomUUID());
  apps.push(app);
  const auth = getAuth(app); connectAuthEmulator(auth, 'http://127.0.0.1:9099');
  const db = getFirestore(app); connectFirestoreEmulator(db, '127.0.0.1', 8080);
  const storage = getStorage(app); connectStorageEmulator(storage, '127.0.0.1', 9199);
  const functions = getFunctions(app, 'asia-southeast1'); connectFunctionsEmulator(functions, '127.0.0.1', 5001);
  const { user } = await createUserWithEmailAndPassword(auth, `fixture-${crypto.randomUUID()}@example.test`, 'Fictional-Password-123!');
  if (verified) { await adminAuth(admin).updateUser(user.uid, { emailVerified: true }); await reload(user); await user.getIdToken(true); }
  return { uid: user.uid, db, storage, call: name => httpsCallable(functions, name) };
}
const profile = { fullName: 'Fictional Test Applicant', phone: '0123456789', icNumber: '000101010001' };
const pdf = Buffer.from('%PDF-1.7\nFictional emulator test fixture only.');
test('private registration, signature checks and atomic duplicate prevention', { timeout: 90000 }, async () => {
  const owner = await account();
  const other = await account();
  const unverified = await account(false);
  await assert.rejects(unverified.call('submitCitizenProfile')({ ...profile, expectedUid: unverified.uid }));
  await assert.rejects(other.call('submitCitizenProfile')({ ...profile, expectedUid: owner.uid }));
  await owner.call('submitCitizenProfile')({ ...profile, expectedUid: owner.uid });
  const citizen = doc(owner.db, 'citizenProfiles', owner.uid);
  assert.equal((await getDoc(citizen)).data().fullName, profile.fullName);
  await assert.rejects(getDoc(doc(other.db, 'citizenProfiles', owner.uid)));
  await assert.rejects(setDoc(citizen, { ...profile, status: 'approved' }));
  await assert.rejects(owner.call('submitCitizenProfile')({ ...profile, uid: other.uid }));

  const attemptId = crypto.randomUUID();
  const identity = ref(owner.storage, `volunteerDocuments/${owner.uid}/${attemptId}/identity`);
  const certificate = ref(owner.storage, `volunteerDocuments/${owner.uid}/${attemptId}/certificate`);
  await assert.rejects(uploadBytes(ref(other.storage, identity.fullPath), pdf, { contentType: 'application/pdf' }));
  await assert.rejects(uploadBytes(identity, pdf, { contentType: 'text/html' }));
  await assert.rejects(uploadBytes(identity, new Uint8Array(5242881), { contentType: 'application/pdf' }));
  await uploadBytes(identity, pdf, { contentType: 'application/pdf' });
  await assert.rejects(uploadBytes(identity, pdf, { contentType: 'application/pdf' }));
  const application = { ...profile, expectedUid: owner.uid, contactEmail: 'fixture@example.test', organisation: '', attemptId };
  await assert.rejects(owner.call('submitVolunteerApplication')(application));
  // Failed finalisation removes unsubmitted files. A retry uploads both again.
  await uploadBytes(identity, pdf, { contentType: 'application/pdf' });
  await uploadBytes(certificate, pdf, { contentType: 'application/pdf' });
  const results = await Promise.allSettled([owner.call('submitVolunteerApplication')(application), owner.call('submitVolunteerApplication')(application)]);
  assert.ok(results.some(result => result.status === 'fulfilled' && result.value.data.status === 'pending'));
  assert.equal((await owner.call('submitVolunteerApplication')(application)).data.status, 'pending');
  const record = await getDoc(doc(owner.db, 'volunteerApplications', owner.uid));
  assert.equal(record.data().attemptId, attemptId);
  assert.equal(record.data().status, 'pending');
  const submittedIdentity = ref(owner.storage, record.data().documentPaths.identity);
  await assert.rejects(getBytes(ref(other.storage, submittedIdentity.fullPath)));
  assert.ok((await getBytes(submittedIdentity)).byteLength > 0);
  await assert.rejects(deleteObject(submittedIdentity));
  await assert.rejects(setDoc(doc(owner.db, 'volunteerApplications', owner.uid), { status: 'approved' }));
  await assert.rejects(owner.call('submitVolunteerApplication')({ ...application, attemptId: crypto.randomUUID() }));

  const invalid = crypto.randomUUID();
  await uploadBytes(ref(other.storage, `volunteerDocuments/${other.uid}/${invalid}/identity`), Buffer.from('not a PDF'), { contentType: 'application/pdf' });
  await uploadBytes(ref(other.storage, `volunteerDocuments/${other.uid}/${invalid}/certificate`), pdf, { contentType: 'application/pdf' });
  await assert.rejects(other.call('submitVolunteerApplication')({ ...application, expectedUid: other.uid, attemptId: invalid }));
  assert.equal((await getDoc(doc(other.db, 'volunteerApplications', other.uid))).exists(), false);
  await other.call('discardVolunteerUploadAttempt')({ expectedUid: other.uid, attemptId: invalid });
});
after(async () => { await Promise.all(apps.map(app => deleteApp(app))); });
