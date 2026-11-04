export class RegistrationError extends Error { constructor(public status: number, message: string) { super(message); } }
const fail = (message: string): never => { throw new RegistrationError(400, message); };
export function validateProfile(input: unknown, volunteer = false): Record<string, string> {
  const allowed = ['fullName', 'phone', 'icNumber', ...(volunteer ? ['contactEmail', 'organisation'] : [])];
  if (!input || typeof input !== 'object' || Array.isArray(input) || Object.keys(input).some(key => !allowed.includes(key))) fail('Unexpected profile fields.');
  const values = input as Record<string, unknown>;
  const text = (key: string, max: number, required = true) => {
    const value = values[key] ?? '';
    if (typeof value !== 'string' || value.length > max || (required && !value.trim())) fail(`Check ${key}.`);
    return (value as string).trim();
  };
  const fullName = text('fullName', 120);
  let phone = text('phone', 30).replace(/[\s()-]/g, '');
  if (/^01\d{8,9}$/.test(phone)) phone = '+60' + phone.slice(1);
  if (!/^\+[1-9]\d{7,14}$/.test(phone)) fail('Enter a valid contact phone number with country code.');
  const icNumber = text('icNumber', 20).replace(/[\s-]/g, '');
  if (!/^\d{12}$/.test(icNumber)) fail('Enter a 12-digit IC number. This does not verify identity.');
  const result: Record<string, string> = { fullName, phone, icNumber };
  if (volunteer) {
    result.contactEmail = text('contactEmail', 254);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(result.contactEmail)) fail('Enter a valid contact email.');
    result.organisation = text('organisation', 160, false);
  }
  return result;
}
export function validateAttempt(value: unknown): string {
  if (typeof value !== 'string' || !/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i.test(value)) fail('Invalid submission reference.');
  return (value as string).toLowerCase();
}
export function validateFile(mime: string, bytes: Uint8Array) {
  if (bytes.length < 1 || bytes.length > 5 * 1024 * 1024) fail('Each document must be between 1 byte and 5 MB.');
  const signatures: Record<string, number[]> = { 'application/pdf': [37,80,68,70,45], 'image/jpeg': [255,216,255], 'image/png': [137,80,78,71,13,10,26,10] };
  if (!signatures[mime]?.every((value, index) => bytes[index] === value)) fail('Upload a genuine PDF, JPEG or PNG document.');
}
