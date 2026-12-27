// Unit tests for registration validation (M1, VR-01 to VR-04, FR-02).
// registerUser is called as a unit; the database and auth modules are mocked,
// so no account is ever written. "No account" means db.user.create was not called.
import { describe, test, expect, vi, beforeEach } from 'vitest';

vi.mock('../../../lib/db.js', () => ({
  db: { user: { findUnique: vi.fn(), create: vi.fn() } },
}));
vi.mock('../../../auth.js', () => ({ signIn: vi.fn(), signOut: vi.fn() }));
// next-auth pulls in Next.js server internals; only its AuthError class is used here.
vi.mock('next-auth', () => ({ AuthError: class AuthError extends Error {} }));

const { db } = await import('../../../lib/db.js');
const { registerUser } = await import('../../../lib/actions/auth-actions.js');

function form({ email = 'unit.worker@test.kaamzone.local', password = 'Worker123', confirmPassword, role = 'WORKER' } = {}) {
  const fd = new FormData();
  fd.set('email', email);
  fd.set('password', password);
  fd.set('confirmPassword', confirmPassword ?? password);
  fd.set('role', role);
  return fd;
}

// E-mail of exactly `total` characters: 64-char local part, 63-char labels, ".com".
function emailOfLength(total) {
  const local = 'l'.repeat(64);
  const fixed = local.length + 1 + 63 + 1 + 63 + 1 + '.com'.length;
  const domain = `${'a'.repeat(63)}.${'b'.repeat(63)}.${'c'.repeat(total - fixed)}.com`;
  const email = `${local}@${domain}`;
  if (email.length !== total) throw new Error(`built ${email.length}, wanted ${total}`);
  return email;
}

async function register(fields) {
  return registerUser(undefined, form(fields));
}

function expectRejected(result, namePattern) {
  expect(result).toHaveProperty('error');
  expect(typeof result.error).toBe('string');
  if (namePattern) expect(result.error).toMatch(namePattern);
  expect(db.user.create).not.toHaveBeenCalled();
}

function expectAccepted(result) {
  expect(result).not.toHaveProperty('error');
  expect(result).toHaveProperty('success');
  expect(db.user.create).toHaveBeenCalledTimes(1);
}

beforeEach(() => {
  vi.clearAllMocks();
  db.user.findUnique.mockResolvedValue(null);
  db.user.create.mockResolvedValue({ id: 'u1' });
});

describe('M1 registration validation: EP', () => {
  test('TC-M1-03: e-mail "user@" is rejected with one message naming the e-mail', async () => {
    expectRejected(await register({ email: 'user@' }), /e-?mail/i);
  });
  test('TC-M1-15: password without an uppercase letter is rejected naming the uppercase rule', async () => {
    expectRejected(await register({ password: 'abcdef12' }), /upper\s*-?case/i);
  });
  test('TC-M1-16: password without a lowercase letter is rejected naming the lowercase rule', async () => {
    expectRejected(await register({ password: 'ABCDEF12' }), /lower\s*-?case/i);
  });
  test('TC-M1-17: password without a digit is rejected naming the digit rule', async () => {
    expectRejected(await register({ password: 'Abcdefgh' }), /digit|number/i);
  });
  test('TC-M1-18: confirmation that differs is rejected with "Passwords do not match"', async () => {
    const result = await register({ password: 'Worker123', confirmPassword: 'Worker124' });
    expectRejected(result);
    expect(result.error).toBe('Passwords do not match');
  });
  test('TC-M1-21: role BOSS is rejected', async () => {
    expectRejected(await register({ role: 'BOSS' }));
  });
});

describe('M1 registration validation: BVA', () => {
  test('TC-M1-05: e-mail of 253 characters (max-1) is accepted', async () => {
    expectAccepted(await register({ email: emailOfLength(253) }));
  });
  test('TC-M1-06: e-mail of 254 characters (max) is accepted', async () => {
    expectAccepted(await register({ email: emailOfLength(254) }));
  });
  test('TC-M1-07: e-mail of 255 characters (max+1) is rejected naming the e-mail', async () => {
    expectRejected(await register({ email: emailOfLength(255) }), /e-?mail/i);
  });
  test('TC-M1-08: password of 7 characters (min-1) is rejected naming the password length', async () => {
    expectRejected(await register({ password: 'Abcdef1' }), /password.*(\d+|length|characters)/i);
  });
  test('TC-M1-09: password of 8 characters (min) is accepted', async () => {
    expectAccepted(await register({ password: 'Abcdef12' }));
  });
  test('TC-M1-10: password of 9 characters (min+1) is accepted', async () => {
    expectAccepted(await register({ password: 'Abcdef123' }));
  });
  test('TC-M1-11: password of 71 characters (max-1) is accepted', async () => {
    expectAccepted(await register({ password: 'Aa1' + 'x'.repeat(68) }));
  });
  test('TC-M1-12: password of 72 characters (max) is accepted', async () => {
    expectAccepted(await register({ password: 'Aa1' + 'x'.repeat(69) }));
  });
  test('TC-M1-13: password of 73 characters (max+1) is rejected naming the password length', async () => {
    expectRejected(await register({ password: 'Aa1' + 'x'.repeat(70) }), /password.*(\d+|length|characters)/i);
  });
});

describe('M1 registration validation: EG', () => {
  test('TC-M1-23: e-mail "bad" and password "abc" give exactly one message, for the e-mail rule', async () => {
    const result = await register({ email: 'bad', password: 'abc' });
    expectRejected(result, /e-?mail/i);
    expect(result.error).not.toMatch(/password/i);
  });
  test('TC-M1-50: 254-character e-mail with two spaces on each side is accepted (trimmed first)', async () => {
    const raw = `  ${emailOfLength(254)}  `;
    expect(raw.length).toBe(258);
    expectAccepted(await register({ email: raw }));
  });
});
