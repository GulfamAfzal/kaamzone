// Integration tests for the employer changing an application's status (M7, FR-47, FR-70)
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

const setApp = (applicationId, status) => updateApplicationStatus(undefined, form({ applicationId, status }));

beforeEach(() => asSession(emp.session));

async function openJobWith(status, jobStatusValue = 'OPEN') {
  const job = await createJob(emp.user.id, { status: jobStatusValue });
  const app = await createApplication(job.id, worker.profile.id, status);
  return { job, app };
}

describe('Equivalence partitioning (EP) — status value (FR-47)', () => {
  test('TC-M7-42: status "HIRED" is refused with a message; stays PENDING', async () => {
    const { app } = await openJobWith('PENDING');
    expect((await setApp(app.id, 'HIRED')).error).toEqual(expect.any(String));
    expect(await appStatus(app.id)).toBe('PENDING');
  });
});

describe('State transition (ST) — application status (FR-47, FR-70)', () => {
  const valid = [
    ['TC-M7-35', 'PENDING', 'REVIEWING'],
    ['TC-M7-36', 'REVIEWING', 'SHORTLISTED'],
    ['TC-M7-37', 'SHORTLISTED', 'INTERVIEW'],
    ['TC-M7-39', 'PENDING', 'REJECTED'],
    ['TC-M7-40', 'REJECTED', 'PENDING'],
  ];
  for (const [id, from, to] of valid) {
    test(`${id}: owner sets ${from} → ${to} on an OPEN job; saved, job stays OPEN`, async () => {
      const { job, app } = await openJobWith(from);
      expect((await setApp(app.id, to)).success).toEqual(expect.any(String));
      expect(await appStatus(app.id)).toBe(to);
      expect(await jobStatus(job.id)).toBe('OPEN');
    });
  }

  test('TC-M7-38: owner sets INTERVIEW → ACCEPTED; application ACCEPTED and job IN_PROGRESS after one request', async () => {
    const { job, app } = await openJobWith('INTERVIEW');
    expect((await setApp(app.id, 'ACCEPTED')).success).toEqual(expect.any(String));
    expect(await appStatus(app.id)).toBe('ACCEPTED');
    expect(await jobStatus(job.id)).toBe('IN_PROGRESS');
  });

  test.skip('TC-M7-95: second ACCEPTED on an IN_PROGRESS job — pending Q-24', () => {});

  test('TC-M7-41: status "WITHDRAWN" from the owner is refused; stays PENDING', async () => {
    const { app } = await openJobWith('PENDING');
    expect((await setApp(app.id, 'WITHDRAWN')).error).toEqual(expect.any(String));
    expect(await appStatus(app.id)).toBe('PENDING');
  });

  test('TC-M7-43: REVIEWING on a WITHDRAWN application is refused; stays WITHDRAWN', async () => {
    const { app } = await openJobWith('WITHDRAWN');
    expect((await setApp(app.id, 'REVIEWING')).error).toEqual(expect.any(String));
    expect(await appStatus(app.id)).toBe('WITHDRAWN');
  });

  test('TC-M7-44: on a COMPLETED job, ACCEPTED → REJECTED is refused; stays ACCEPTED', async () => {
    const { app } = await openJobWith('ACCEPTED', 'COMPLETED');
    expect((await setApp(app.id, 'REJECTED')).error).toEqual(expect.any(String));
    expect(await appStatus(app.id)).toBe('ACCEPTED');
  });

  test('TC-M7-45: on a CANCELLED job, PENDING → REVIEWING is refused; stays PENDING', async () => {
    const { app } = await openJobWith('PENDING', 'CANCELLED');
    expect((await setApp(app.id, 'REVIEWING')).error).toEqual(expect.any(String));
    expect(await appStatus(app.id)).toBe('PENDING');
  });

  test('TC-M7-46: on a COMPLETED job, the worker of a PENDING application cannot withdraw it', async () => {
    const job = await createJob(emp.user.id, { status: 'COMPLETED' });
    const hired = await createWorker();
    await createApplication(job.id, hired.profile.id, 'ACCEPTED');
    const app = await createApplication(job.id, worker.profile.id, 'PENDING');
    asSession(worker.session);
    expect((await withdrawApplication(undefined, form({ applicationId: app.id }))).error).toEqual(expect.any(String));
    expect(await appStatus(app.id)).toBe('PENDING');
  });
});

describe('Security (SEC) — only the job owner changes status (FR-16)', () => {
  test('TC-M7-47: employer B cannot set REVIEWING on A\'s PENDING application', async () => {
    const { app } = await openJobWith('PENDING');
    const b = await createEmployer();
    asSession(b.session);
    expect((await setApp(app.id, 'REVIEWING')).error).toEqual(expect.any(String));
    expect(await appStatus(app.id)).toBe('PENDING');
  });
});
