// Integration tests for a worker withdrawing an application (M7, FR-68, BR-12)
// against the real MariaDB database. Only auth(), next/cache and next/navigation are mocked.
import { describe, test, expect, vi, beforeEach, afterAll } from 'vitest';
import { db, createEmployer, createWorker, createJob, createApplication, form, cleanup } from './helpers/fixtures.js';

vi.mock('../../../auth.js', () => ({ auth: vi.fn() }));
vi.mock('next/cache', () => ({ revalidatePath: vi.fn() }));
vi.mock('next/navigation', () => ({
  redirect: vi.fn((url) => { throw new Error(`NEXT_REDIRECT:${url}`); }),
  notFound: vi.fn(() => { throw new Error('NEXT_NOT_FOUND'); }),
}));

const { auth } = await import('../../../auth.js');
const { applyForJob, updateApplicationStatus, withdrawApplication } = await import('../../../lib/actions/application-actions.js');

const asSession = (s) => auth.mockResolvedValue(s);
const appStatus = async (id) => (await db.application.findUnique({ where: { id } })).status;
const jobStatus = async (id) => (await db.job.findUnique({ where: { id } })).status;
const appsOf = (jobId) => db.application.findMany({ where: { jobId } });
let emp;
let worker;

beforeEach(async () => {
  vi.clearAllMocks();
  emp = await createEmployer();
  worker = await createWorker();
});
afterAll(async () => { await cleanup(); await db.$disconnect(); });

const withdraw = (applicationId) => withdrawApplication(undefined, form({ applicationId }));

beforeEach(() => asSession(worker.session));

async function appIn(status, jobStatusValue = 'OPEN') {
  const job = await createJob(emp.user.id, { status: jobStatusValue });
  return createApplication(job.id, worker.profile.id, status);
}

describe('State transition (ST) — withdraw (FR-68, BR-12)', () => {
  const allowed = [['TC-M7-48', 'PENDING'], ['TC-M7-49', 'REVIEWING'], ['TC-M7-50', 'SHORTLISTED'], ['TC-M7-51', 'INTERVIEW']];
  for (const [id, from] of allowed) {
    test(`${id}: worker withdraws own ${from} application on an OPEN job; status WITHDRAWN`, async () => {
      const app = await appIn(from);
      expect((await withdraw(app.id)).success).toEqual(expect.any(String));
      expect(await appStatus(app.id)).toBe('WITHDRAWN');
    });
  }

  test('TC-M7-52: own ACCEPTED application (job IN_PROGRESS) cannot be withdrawn; stays ACCEPTED', async () => {
    const app = await appIn('ACCEPTED', 'IN_PROGRESS');
    expect((await withdraw(app.id)).error).toEqual(expect.any(String));
    expect(await appStatus(app.id)).toBe('ACCEPTED');
  });

  test('TC-M7-53: own REJECTED application cannot be withdrawn; stays REJECTED', async () => {
    const app = await appIn('REJECTED');
    expect((await withdraw(app.id)).error).toEqual(expect.any(String));
    expect(await appStatus(app.id)).toBe('REJECTED');
  });

  test('TC-M7-54: an already WITHDRAWN application cannot be withdrawn again; stays WITHDRAWN', async () => {
    const app = await appIn('WITHDRAWN');
    expect((await withdraw(app.id)).error).toEqual(expect.any(String));
    expect(await appStatus(app.id)).toBe('WITHDRAWN');
  });

  test('TC-M7-55: after withdrawing, applying again gets "You have already applied to this job."; no new row', async () => {
    const app = await appIn('PENDING');
    await withdraw(app.id);
    const res = await applyForJob(undefined, form({ jobId: app.jobId, message: 'a'.repeat(50) }));
    expect(res).toEqual({ error: 'You have already applied to this job.' });
    expect(await appsOf(app.jobId)).toHaveLength(1);
    expect(await appStatus(app.id)).toBe('WITHDRAWN');
  });

  test.skip('TC-M7-99: withdraw a PENDING application of a CANCELLED job — pending Q-26', () => {});
});

describe('Security (SEC) — only the applicant withdraws (BR-12, FR-16)', () => {
  test('TC-M7-56: worker W2 cannot withdraw W1\'s PENDING application', async () => {
    const app = await appIn('PENDING');
    const w2 = await createWorker();
    asSession(w2.session);
    expect((await withdraw(app.id)).error).toEqual(expect.any(String));
    expect(await appStatus(app.id)).toBe('PENDING');
  });

  test('TC-M7-57: the job owner (employer) cannot withdraw a PENDING application of their job', async () => {
    const app = await appIn('PENDING');
    asSession(emp.session);
    expect((await withdraw(app.id)).error).toEqual(expect.any(String));
    expect(await appStatus(app.id)).toBe('PENDING');
  });
});
