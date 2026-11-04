export class RegistrationError extends Error {
  constructor(code, message) { super(message); this.code = code; }
}
const fail = (message) => { throw new RegistrationError('invalid-argument', message); };
export function verifiedUid(auth) {
  if (!auth?.uid) throw new RegistrationError('unauthenticated', 'Sign in before saving.');
  if (auth.token.email_verified !== true) throw new RegistrationError('permission-denied', 'Verify your email before continuing.');
  return auth.uid;
}
export function validateProfile(input, volunteer = false) {
  const allowed = ['fullName', 'phone', 'icNumber', ...(volunteer ? ['contactEmail', 'organisation'] : [])];
  if (!input || typeof input !== 'object' || Array.isArray(input) || Object.keys(input).some(key => !allowed.includes(key))) fail('Unexpected profile fields.');
  const text = (key, max, required = true) => {
    const value = input[key] ?? '';
    if (typeof value !== 'string' || value.length > max || (required && !value.trim())) fail(`Check ${key}.`);
    return value.trim();
  };
  const fullName = text('fullName', 120);
  let phone = text('phone', 30).replace(/[\s()-]/g, '');
  if (/^01\d{8,9}$/.test(phone)) phone = '+60' + phone.slice(1);
  if (!/^\+[1-9]\d{7,14}$/.test(phone)) fail('Enter a valid contact phone number with country code.');
  const icNumber = text('icNumber', 20).replace(/[\s-]/g, '');
  if (!/^\d{12}$/.test(icNumber)) fail('Enter a 12-digit IC number. This does not verify identity.');
  const result = { fullName, phone, icNumber };
  if (volunteer) {
    result.contactEmail = text('contactEmail', 254);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(result.contactEmail)) fail('Enter a valid contact email.');
    result.organisation = text('organisation', 160, false);
  }
  return result;
}
export function validateAttempt(value) {
  if (typeof value !== 'string' || !/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i.test(value)) fail('Invalid submission reference.');
  return value;
}
export function validateFile(metadata, bytes) {
  const size = Number(metadata.size);
  if (!Number.isFinite(size) || size < 1 || size > 5 * 1024 * 1024) fail('Each document must be between 1 byte and 5 MB.');
  const signatures = {
    'application/pdf': bytes.subarray(0, 5).equals(Buffer.from('%PDF-')),
    'image/jpeg': bytes.subarray(0, 3).equals(Buffer.from([255, 216, 255])),
    'image/png': bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])),
  };
  if (!signatures[metadata.contentType]) fail('Upload a genuine PDF, JPEG or PNG document.');
}
