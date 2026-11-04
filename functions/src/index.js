import { initializeApp } from 'firebase-admin/app';
import { getFirestore, FieldValue, Timestamp } from 'firebase-admin/firestore';
import { getStorage } from 'firebase-admin/storage';
import { onCall, HttpsError } from 'firebase-functions/v2/https';
import { RegistrationError, verifiedUid, validateProfile, validateFile, validateAttempt } from './validation.js';

initializeApp();
const db = getFirestore();
const bucket = () => getStorage().bucket('rescuflow.firebasestorage.app');
const options = { region: 'asia-southeast1', minInstances: 0, maxInstances: 1, concurrency: 20, memory: '256MiB', timeoutSeconds: 30 };
async function removeAttempt(uid, attemptId) {
  const application = await db.doc(`volunteerApplications/${uid}`).get();
  if (application.exists && application.data().attemptId === attemptId) return;
  await Promise.all(['identity', 'certificate'].flatMap(kind =>
    ['volunteerDocuments', 'submittedVolunteerDocuments'].map(prefix => bucket().file(`${prefix}/${uid}/${attemptId}/${kind}`).delete({ ignoreNotFound: true }))));
}
async function leased(uid, attemptId, action) {
  const lock = db.doc(`registrationLocks/${uid}`);
  const previous = await db.runTransaction(async transaction => {
    const current = await transaction.get(lock);
    if (current.exists && current.data().expiresAt.toMillis() > Date.now())
      throw new RegistrationError('aborted', 'A submission is processing. Wait briefly and reload your application status.');
    transaction.set(lock, { attemptId, expiresAt: Timestamp.fromMillis(Date.now() + 120000) });
    return current.exists ? current.data().attemptId : null;
  });
  try {
    if (previous && previous !== attemptId) await removeAttempt(uid, previous);
    return await action();
  } finally {
    // Keep the lease if cleanup fails; a subsequent retry can recover after expiry.
    await removeAttempt(uid, attemptId);
    await lock.delete();
  }
}
function command(handler) {
  return onCall(options, async request => {
    try { return await handler(request, verifiedUid(request.auth)); }
    catch (error) {
      if (error instanceof RegistrationError) throw new HttpsError(error.code, error.message);
      if (error instanceof HttpsError) throw error;
      // Do not log request bodies, identity details, filenames or provider errors.
      throw new HttpsError('internal', 'Registration could not be saved. Please retry.');
    }
  });
}
export const submitCitizenProfile = command(async (request, uid) => {
  const { expectedUid, ...input } = request.data || {};
  if (expectedUid !== uid) throw new RegistrationError('permission-denied', 'Your account changed. Sign in again before saving.');
  const profile = validateProfile(input);
  const ref = db.doc(`citizenProfiles/${uid}`);
  await db.runTransaction(async transaction => {
    const existing = await transaction.get(ref);
    transaction.set(ref, {
      ...profile, uid, schemaVersion: 1, phoneVerified: false,
      email: request.auth.token.email || '',
      createdAt: existing.exists ? existing.data().createdAt : FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
    });
  });
  return { saved: true };
});

export const submitVolunteerApplication = command(async (request, uid) => {
  if (!request.data || typeof request.data !== 'object') throw new RegistrationError('invalid-argument', 'Provide application details.');
  const { expectedUid, attemptId: rawAttempt, ...input } = request.data;
  if (expectedUid !== uid) throw new RegistrationError('permission-denied', 'Your account changed. Sign in again before saving.');
  const attemptId = validateAttempt(rawAttempt);
  const profile = validateProfile(input, true);
  const ref = db.doc(`volunteerApplications/${uid}`);
  const existing = await ref.get();
  if (existing.exists) {
    if (existing.data().attemptId === attemptId) return { saved: true, status: existing.data().status };
    throw new RegistrationError('already-exists', 'An application already exists. Check its saved status.');
  }
  return leased(uid, attemptId, async () => {
  const currentApplication = await ref.get();
  if (currentApplication.exists) {
    if (currentApplication.data().attemptId === attemptId) return { saved: true, status: currentApplication.data().status };
    throw new RegistrationError('already-exists', 'An application already exists. Check its saved status.');
  }
  const documentPaths = {};
  const validated = [];
  for (const kind of ['identity', 'certificate']) {
    const path = `volunteerDocuments/${uid}/${attemptId}/${kind}`;
    const file = bucket().file(path);
    let metadata, bytes;
    try {
      [metadata] = await file.getMetadata();
      [bytes] = await file.download({ start: 0, end: 7 });
    } catch { throw new RegistrationError('failed-precondition', 'Both documents must finish uploading. Please retry submission.'); }
    validateFile(metadata, bytes);
    validated.push({ kind, path, metadata });
  }
  // Validate both documents before copying either into submitted storage.
  for (const { kind, path, metadata } of validated) {
    // Copy the validated generation into server-only storage. A client deleting a
    // staging file cannot remove or replace the document used by the application.
    const submittedPath = `submittedVolunteerDocuments/${uid}/${attemptId}/${kind}`;
    const submitted = bucket().file(submittedPath);
    try { await bucket().file(path, { generation: metadata.generation }).copy(submitted, { preconditionOpts: { ifGenerationMatch: 0 } }); }
    catch (error) {
      if (Number(error.code) !== 412) throw new RegistrationError('failed-precondition', 'The uploaded file changed. Please retry submission.');
      // A concurrent retry for this same UID/attempt may have already copied it.
      const [copiedMetadata] = await submitted.getMetadata();
      const [copiedBytes] = await submitted.download({ start: 0, end: 7 });
      validateFile(copiedMetadata, copiedBytes);
    }
    await submitted.setMetadata({ metadata: { firebaseStorageDownloadTokens: null } });
    documentPaths[kind] = submittedPath;
  }
  await db.runTransaction(async transaction => {
    const current = await transaction.get(ref);
    if (current.exists) {
      if (current.data().attemptId === attemptId) return;
      throw new RegistrationError('already-exists', 'An application already exists. Check its saved status.');
    }
    transaction.create(ref, {
      ...profile, uid, schemaVersion: 1, phoneVerified: false, status: 'pending',
      attemptId, documentPaths, submittedAt: FieldValue.serverTimestamp(), updatedAt: FieldValue.serverTimestamp(),
    });
  });
  await Promise.allSettled(['identity', 'certificate'].map(kind => bucket().file(`volunteerDocuments/${uid}/${attemptId}/${kind}`).delete()));
  return { saved: true, status: 'pending' };
  });
});

export const discardVolunteerUploadAttempt = command(async (request, uid) => {
  if (request.data?.expectedUid !== uid) throw new RegistrationError('permission-denied', 'Your account changed.');
  const attemptId = validateAttempt(request.data?.attemptId);
  await leased(uid, attemptId, async () => { await removeAttempt(uid, attemptId); });
  return { discarded: true };
});
