// Integration tests for registration (M1, FR-01 to FR-04, BR-03) against the real MariaDB database.
// auth.js (signIn/signOut) and next-auth's AuthError are replaced; registerUser and the database are real.
import { describe, test, expect, vi, afterEach, afterAll } from 'vitest';
import bcrypt from 'bcryptjs';
import { db, TAG, form, cleanup } from './helpers/fixtures.js';

vi.mock('../../../auth.js', () => ({ signIn: vi.fn(), signOut: vi.fn() }));
vi.mock('next-auth', () => ({ AuthError: class AuthError extends Error {} }));

const { registerUser } = await import('../../../lib/actions/auth-actions.js');

const FIXED = ['new.worker@test.kaamzone.local', 'new.employer@test.kaamzone.local', 'ali.khan@test.kaamzone.local', 'hash.check@test.kaamzone.local'];
const race = `${TAG}.race@test.kaamzone.local`;
const register = (f) => registerUser(undefined, form({ password: 'Worker123', confirmPassword: f.password ?? 'Worker123', role: 'WORKER', ...f }));
const rowsWith = (email) => db.user.findMany({ where: { email } });

afterEach(async () => { await cleanup(FIXED); vi.restoreAllMocks(); });
afterAll(async () => { await cleanup(FIXED); await db.$disconnect(); });

describe('Equivalence partitioning (EP) — valid and duplicate registrations (FR-01, FR-03, BR-03)', () => {
  test('TC-M1-01: valid worker registration creates exactly one WORKER row', async () => {
    const res = await register({ email: 'new.worker@test.kaamzone.local' });
    expect(res.success).toEqual(expect.any(String));
    const rows = await rowsWith('new.worker@test.kaamzone.local');
    expect(rows).toHaveLength(1);
    expect(rows[0].role).toBe('WORKER');
  });

  test('TC-M1-02: valid employer registration creates one JOB_PROVIDER row', async () => {
    const res = await register({ email: 'new.employer@test.kaamzone.local', password: 'Employer123', role: 'JOB_PROVIDER' });
    expect(res.success).toEqual(expect.any(String));
    const rows = await rowsWith('new.employer@test.kaamzone.local');
    expect(rows).toHaveLength(1);
    expect(rows[0].role).toBe('JOB_PROVIDER');
  });

  test('TC-M1-04: e-mail with spaces and mixed case is stored trimmed and in lower case', async () => {
    const res = await register({ email: '  Ali.Khan@Test.KAAMZONE.local  ' });
    expect(res.success).toEqual(expect.any(String));
    expect(await rowsWith('ali.khan@test.kaamzone.local')).toHaveLength(1);
  });

  test('TC-M1-20: registration without a role is rejected; no account', async () => {
    const fd = form({ email: 'new.worker@test.kaamzone.local', password: 'Worker123', confirmPassword: 'Worker123' });
    const res = await registerUser(undefined, fd);
    expect(res.error).toEqual(expect.any(String));
    expect(await rowsWith('new.worker@test.kaamzone.local')).toHaveLength(0);
  });

  test('TC-M1-24: the seeded worker e-mail is rejected with "Email already in use."; still one row', async () => {
    const res = await register({ email: 'worker@test.kaamzone.local' });
    expect(res).toEqual({ error: 'Email already in use.' });
    expect(await rowsWith('worker@test.kaamzone.local')).toHaveLength(1);
  });

  test('TC-M1-25: a case variant of the seeded e-mail is rejected with "Email already in use."', async () => {
    const res = await register({ email: 'WORKER@Test.Kaamzone.local' });
    expect(res).toEqual({ error: 'Email already in use.' });
    expect(await rowsWith('worker@test.kaamzone.local')).toHaveLength(1);
  });
});

describe('Error guessing (EG) — race, injection, empty form', () => {
  test('TC-M1-26: two parallel registrations with one new e-mail create one account; the other gets "Email already in use."', async () => {
    const results = await Promise.all([register({ email: race }), register({ email: race })]);
    expect(await rowsWith(race)).toHaveLength(1);
    expect(results).toEqual(expect.arrayContaining([{ error: 'Email already in use.' }]));
  });

  test("TC-M1-47: e-mail ' OR 1=1 --@x is rejected as invalid; User row count unchanged", async () => {
    const before = await db.user.count();
    const res = await register({ email: "' OR 1=1 --@x" });
    expect(res.error).toEqual(expect.any(String));
    expect(await db.user.count()).toBe(before);
  });

  test('TC-M1-48: all fields empty is rejected with one message for the e-mail rule; no account', async () => {
    const before = await db.user.count();
    const res = await registerUser(undefined, form({ email: '', password: '', confirmPassword: '', role: '' }));
    expect(res).toEqual({ error: expect.stringMatching(/email/i) });
    expect(await db.user.count()).toBe(before);
  });
});

describe('Security (SEC) — role and password storage (FR-10, FR-04, NFR-04)', () => {
  test('TC-M1-19: role ADMIN posted directly is rejected; no ADMIN row created', async () => {
    const res = await register({ email: 'new.worker@test.kaamzone.local', role: 'ADMIN' });
    expect(res.error).toEqual(expect.any(String));
    expect(await rowsWith('new.worker@test.kaamzone.local')).toHaveLength(0);
  });

  test('TC-M1-51: stored hash is bcrypt cost 12, matches the password, and the password is never logged', async () => {
    const logged = [];
    for (const m of ['log', 'info', 'warn', 'error', 'debug']) {
      vi.spyOn(console, m).mockImplementation((...a) => { logged.push(a.map(String).join(' ')); });
    }
    const res = await register({ email: 'hash.check@test.kaamzone.local' });
    expect(res.success).toEqual(expect.any(String));
    const [user] = await rowsWith('hash.check@test.kaamzone.local');
    expect(user.passwordHash).not.toBe('Worker123');
    expect(user.passwordHash).toMatch(/^\$2[ab]\$12\$/);
    expect(await bcrypt.compare('Worker123', user.passwordHash)).toBe(true);
    expect(logged.some((l) => l.includes('Worker123'))).toBe(false);
  });
});
