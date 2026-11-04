import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validateProfile, validateFile, verifiedUid, validateAttempt } from '../src/validation.js';

const input = { fullName: 'Fictional Applicant', phone: '0123456789', icNumber: '000101010001' };
test('auth and email verification are trusted requirements', () => {
  assert.throws(() => verifiedUid(null));
  assert.throws(() => verifiedUid({ uid: 'a', token: { email_verified: false } }));
  assert.equal(verifiedUid({ uid: 'a', token: { email_verified: true } }), 'a');
});
test('normalises contact data, rejects extra privileged fields and malformed IC', () => {
  assert.equal(validateProfile(input).phone, '+60123456789');
  assert.throws(() => validateProfile({ ...input, status: 'approved' }));
  assert.throws(() => validateProfile({ ...input, icNumber: 'wrong' }));
  assert.throws(() => validateProfile({ ...input, uid: 'another-user' }));
});
test('rejects oversized, empty and disguised uploads', () => {
  assert.throws(() => validateFile({ size: 0, contentType: 'application/pdf' }, Buffer.from('%PDF-')));
  assert.throws(() => validateFile({ size: 5242881, contentType: 'application/pdf' }, Buffer.from('%PDF-')));
  assert.throws(() => validateFile({ size: 30, contentType: 'application/pdf' }, Buffer.from('<html>')));
  validateFile({ size: 30, contentType: 'application/pdf' }, Buffer.from('%PDF-1.7'));
  validateFile({ size: 30, contentType: 'image/jpeg' }, Buffer.from([255, 216, 255, 224]));
});
test('attempt identifiers cannot escape the authenticated UID path', () => {
  assert.throws(() => validateAttempt('../other'));
  assert.throws(() => validateAttempt('a/b'));
  assert.equal(validateAttempt('11111111-1111-4111-8111-111111111111'), '11111111-1111-4111-8111-111111111111');
});
