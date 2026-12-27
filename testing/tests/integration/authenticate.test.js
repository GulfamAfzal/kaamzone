// Integration tests for sign-in and suspension (M1 FR-06 to FR-08, FR-73; M2 FR-16) against the real database.
// The real auth.js (authorize + jwt callbacks) runs; only the NextAuth framework shell is replaced by a
// thin stand-in: signIn() calls the Credentials authorize() and throws CredentialsSignin on null, and
// auth() runs the jwt callback on the stored token, as NextAuth does on each server-side session check.
import { describe, test, expect, vi, afterAll } from 'vitest';
import bcrypt from 'bcryptjs';
import { db, createUser, createEmployer, createJob, createApplication, form, cleanup } from './helpers/fixtures.js';

const state = vi.hoisted(() => ({ config: null, token: null }));

vi.mock('next-auth', () => {
  class AuthError extends Error { constructor(type) { super(type); this.type = type; } }
  return {
    AuthError,
    default: (config) => {
      state.config = config;
      return {
        signIn: async (_provider, { email, password }) => {
          const user = await config.providers[0].authorize({ email, password });
          if (!user) throw new AuthError('CredentialsSignin');
          state.token = await config.callbacks.jwt({ token: { sub: user.id }, user });
          return user;
        },
        signOut: async () => { state.token = null; },
        auth: async () => {
          if (!state.token) return null;
          const token = await config.callbacks.jwt({ token: { ...state.token } });
          return token ? { user: { id: token.sub, role: token.role } } : null;
        },
      };
    },
  };
});
vi.mock('next-auth/providers/credentials', () => ({ default: (cfg) => ({ id: 'credentials', ...cfg }) }));
vi.mock('next/cache', () => ({ revalidatePath: vi.fn() }));
vi.mock('next/navigation', () => ({ redirect: vi.fn((url) => { throw new Error(`NEXT_REDIRECT:${url}`); }) }));

const { authenticate } = await import('../../../lib/actions/auth-actions.js');
const { withdrawApplication } = await import('../../../lib/actions/application-actions.js');

const INVALID = 'Invalid email or password.';
const login = (email, password) => { state.token = null; return authenticate(undefined, form({ email, password })); };

async function workerWithPassword(password = 'Worker123') {
  const user = await createUser('WORKER', { passwordHash: await bcrypt.hash(password, 4) });
  return user;
}

afterAll(async () => { await cleanup(); await db.$disconnect(); });

describe('Equivalence partitioning (EP) — e-mail case (FR-06)', () => {
  test('TC-M1-31: Worker@TEST.kaamzone.local / Worker123 signs in; redirect target /dashboard/worker', async () => {
    const res = await login('Worker@TEST.kaamzone.local', 'Worker123');
    expect(res).toMatchObject({ success: true, redirectTo: '/dashboard/worker' });
    expect(state.token?.sub).toEqual(expect.any(String));
  });
});

describe('Decision table (DT) — sign-in rules (FR-07)', () => {
  test('TC-M1-32: rule 5, seeded worker with a wrong password gets "Invalid email or password."; no session', async () => {
    expect(await login('worker@test.kaamzone.local', 'Wrong1234')).toBe(INVALID);
    expect(state.token).toBeNull();
  });

  test('TC-M1-33: rule 6, unregistered e-mail gets the identical message; no session', async () => {
    expect(await login('nobody@test.kaamzone.local', 'Worker123')).toBe(INVALID);
    expect(state.token).toBeNull();
  });
});

describe('State transition (ST) — suspension (FR-08, BR-08, FR-57)', () => {
  test('TC-M1-34: a suspended account with correct credentials is refused; no session', async () => {
    const user = await workerWithPassword();
    await db.user.update({ where: { id: user.id }, data: { isActive: false } });
    const res = await login(user.email, 'Worker123');
    expect(res).not.toMatchObject({ success: true }); // which message: pending Q-02
    expect(state.token).toBeNull();
  });

  test('TC-M1-46: suspended then reactivated account signs in; redirect target /dashboard/worker', async () => {
    const user = await workerWithPassword();
    await db.user.update({ where: { id: user.id }, data: { isActive: false } });
    await db.user.update({ where: { id: user.id }, data: { isActive: true } });
    expect(await login(user.email, 'Worker123')).toMatchObject({ success: true, redirectTo: '/dashboard/worker' });
  });
});

describe('Error guessing (EG) — 72-character password', () => {
  test.skip('TC-M1-14: 72 characters of 2-byte UTF-8 — pending Q-01', () => {});
});

describe('Security (SEC) — token issued before suspension (FR-73, FR-16)', () => {
  async function suspendedWorkerWithPendingApp() {
    const user = await workerWithPassword();
    const profile = await db.workerProfile.create({
      data: {
        userId: user.id, fullName: 'Integ Worker', phoneNumber: `03${Date.now().toString().slice(-9)}`, cnicNumber: `${Date.now()}`.padEnd(13, '7'),
        paymentType: 'JazzCash', accountNumber: '03001234567', province: 'Punjab', district: 'Lahore', tehsil: 'Lahore City', skills: ['Plumbing'],
      },
    });
    const emp = await createEmployer();
    const job = await createJob(emp.user.id);
    const app = await createApplication(job.id, profile.id, 'PENDING');
    expect(await login(user.email, 'Worker123')).toMatchObject({ success: true }); // token issued
    await db.user.update({ where: { id: user.id }, data: { isActive: false } });
    return app;
  }

  test('TC-M1-37: after suspension, the old token cannot withdraw an application; no data changed', async () => {
    const app = await suspendedWorkerWithPendingApp();
    const res = await withdrawApplication(undefined, form({ applicationId: app.id }));
    expect(res.error).toEqual(expect.any(String));
    expect((await db.application.findUnique({ where: { id: app.id } })).status).toBe('PENDING');
  });

  test('TC-M2-33: rule 2, suspended worker\'s session cannot withdraw own PENDING application; stays PENDING', async () => {
    const app = await suspendedWorkerWithPendingApp();
    const res = await withdrawApplication(undefined, form({ applicationId: app.id }));
    expect(res.error).toEqual(expect.any(String));
    expect((await db.application.findUnique({ where: { id: app.id } })).status).toBe('PENDING');
  });
});
