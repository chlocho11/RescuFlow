import { validateProfile, validateFile, validateAttempt } from './validation.ts';
function rejects(action: () => unknown) { let denied = false; try { action(); } catch { denied = true; } if (!denied) throw new Error('Invalid input allowed'); }
Deno.test('registration rejects privileged fields and preserves contact-only phone semantics', () => {
  const input = { fullName: ' Fictional Applicant ', phone: '012-345 6789', icNumber: '000101-01-0001' };
  const profile = validateProfile(input);
  if (profile.fullName !== 'Fictional Applicant' || profile.phone !== '+60123456789' || profile.icNumber !== '000101010001') throw new Error('Normalisation failed');
  rejects(() => validateProfile({ ...input, status: 'approved' }));
  rejects(() => validateProfile({ ...input, uid: 'another-user' }));
  rejects(() => validateProfile({ ...input, icNumber: '123' }));
  rejects(() => validateProfile({ ...input, contactEmail: 'invalid' }, true));
});
Deno.test('file headers and upload attempts are trusted-boundary constraints', () => {
  validateFile('application/pdf', new TextEncoder().encode('%PDF-1.7'));
  rejects(() => validateFile('application/pdf', new TextEncoder().encode('not a PDF')));
  rejects(() => validateFile('image/png', new Uint8Array(5242881)));
  rejects(() => validateFile('text/html', new TextEncoder().encode('%PDF-1.7')));
  rejects(() => validateAttempt('../another-user'));
  validateAttempt(crypto.randomUUID());
  const upper = 'ABCDEF12-ABCD-4BCD-8BCD-ABCDEF123456';
  if (validateAttempt(upper) !== upper.toLowerCase()) throw new Error('Attempt IDs must match PostgreSQL UUID canonicalisation');
});
