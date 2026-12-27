// Integration tests for job posting and job status (M5) against the real MariaDB database.
// Only the framework edges are mocked: auth() (the session), next/cache and next/navigation.
// Expected results come from testing/3-design/M5-job-posting.md (SRS v1.1).
import { describe, test, expect, vi, beforeEach, afterEach, afterAll } from 'vitest';
import {
  db, createEmployer, createWorker, createAdmin, createJob, createApplication, jobForm, form, callRedirecting, cleanup,
} from './helpers/fixtures.js';

vi.mock('../../../auth.js', () => ({ auth: vi.fn() }));
vi.mock('next/cache', () => ({ revalidatePath: vi.fn() }));
vi.mock('next/navigation', () => ({
  redirect: vi.fn((url) => { throw new Error(`NEXT_REDIRECT:${url}`); }),
  notFound: vi.fn(() => { throw new Error('NEXT_NOT_FOUND'); }),
}));

const { auth } = await import('../../../auth.js');
const { createJob: createJobAction, updateJob, updateJobStatus } = await import('../../../lib/actions/job-actions.js');
const { updateApplicationStatus, withdrawApplication } = await import('../../../lib/actions/application-actions.js');

const FIX = 'Please fix the highlighted fields.';
let emp;

const asSession = (s) => auth.mockResolvedValue(s);
const jobsOf = (clientId) => db.job.findMany({ where: { clientId } });
const statusOf = async (id) => (await db.job.findUnique({ where: { id } })).status;
const appStatus = async (id) => (await db.application.findUnique({ where: { id } })).status;
const setStatus = (jobId, status) => updateJobStatus(undefined, form({ jobId, status }));
const post = (overrides) => callRedirecting(() => createJobAction(undefined, jobForm(overrides)));

function karachiDate(offsetDays = 0) {
  const d = new Date(Date.now() + offsetDays * 86400000);
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Karachi' }).format(d); // YYYY-MM-DD
}

beforeEach(async () => {
  vi.clearAllMocks();
  emp = await createEmployer();
  asSession(emp.session);
});
afterEach(() => vi.restoreAllMocks());
afterAll(async () => { await cleanup(); await db.$disconnect(); });

describe('Decision table (DT) — who may post a job (FR-28)', () => {
  test('TC-M5-01: no session is refused and no Job row is created', async () => {
    asSession(null);
    const { result } = await post();
    expect(result.error).toEqual(expect.any(String));
    expect(await jobsOf(emp.user.id)).toHaveLength(0);
  });

  test('TC-M5-02: WORKER session is refused and no Job row is created', async () => {
    const w = await createWorker();
    asSession(w.session);
    const { result } = await post();
    expect(result.error).toEqual(expect.any(String));
    expect(await jobsOf(w.user.id)).toHaveLength(0);
  });

  test('TC-M5-03: ADMIN session is refused (only Employers post) and no Job row is created', async () => {
    const a = await createAdmin();
    asSession(a.session);
    const { result } = await post();
    expect(result.error).toEqual(expect.any(String));
    expect(await jobsOf(a.user.id)).toHaveLength(0);
  });

  test('TC-M5-04: employer without an employer profile is refused and no Job row is created', async () => {
    await db.clientProfile.delete({ where: { userId: emp.user.id } });
    const { result } = await post();
    expect(result.error).toEqual(expect.any(String));
    expect(await jobsOf(emp.user.id)).toHaveLength(0);
  });

  test('TC-M5-05: employer with profile and a 3-character title gets the fix message and a title error; nothing saved', async () => {
    const { result } = await post({ title: 'Fix' });
    expect(result.error).toBe(FIX);
    expect(result.fieldErrors.title).toEqual(expect.any(String));
    expect(await jobsOf(emp.user.id)).toHaveLength(0);
  });

  test('TC-M5-06: employer with profile and a valid form creates one OPEN job owned by the employer', async () => {
    const { redirect } = await post();
    expect(redirect).toEqual(expect.any(String));
    const jobs = await jobsOf(emp.user.id);
    expect(jobs).toHaveLength(1);
    expect(jobs[0].status).toBe('OPEN');
    expect(jobs[0].clientId).toBe(emp.user.id);
  });
});

describe('Boundary value analysis (BVA) — budget computed by the server (BR-07) and start date', () => {
  test('TC-M5-109: totalDays 1 × salaryPerDay 500 saves budget 500', async () => {
    await post({ totalDays: '1', salaryPerDay: '500' });
    const [job] = await jobsOf(emp.user.id);
    expect(Number(job.budget)).toBe(500);
  });

  test('TC-M5-63: totalDays 365 × salaryPerDay 100000 saves budget 36500000', async () => {
    await post({ totalDays: '365', salaryPerDay: '100000' });
    const [job] = await jobsOf(emp.user.id);
    expect(Number(job.budget)).toBe(36500000);
  });

  test.skip('TC-M5-111: start date yesterday (Asia/Karachi) — pending Q-11', () => {});

  test('TC-M5-112: start date today in Asia/Karachi is saved as OPEN with that date', async () => {
    const today = karachiDate();
    await post({ startDate: today });
    const [job] = await jobsOf(emp.user.id);
    expect(job.status).toBe('OPEN');
    expect(job.startDate.toISOString().slice(0, 10)).toBe(today);
  });
});

describe('Security (SEC) — server ignores a client budget and checks ownership', () => {
  test('TC-M5-62: an extra budget = 1 field is ignored; budget saved as 10 × 1500 = 15000', async () => {
    const fd = jobForm({ totalDays: '10', salaryPerDay: '1500' });
    fd.set('budget', '1');
    await callRedirecting(() => createJobAction(undefined, fd));
    const [job] = await jobsOf(emp.user.id);
    expect(Number(job.budget)).toBe(15000);
  });

  test('TC-M5-85: employer B cannot cancel employer A\'s OPEN job', async () => {
    const job = await createJob(emp.user.id);
    const b = await createEmployer();
    asSession(b.session);
    const res = await setStatus(job.id, 'CANCELLED');
    expect(res.error).toEqual(expect.any(String));
    expect(await statusOf(job.id)).toBe('OPEN');
  });

  test('TC-M5-86: worker session and no session cannot cancel an OPEN job', async () => {
    const job = await createJob(emp.user.id);
    const w = await createWorker();
    asSession(w.session);
    expect((await setStatus(job.id, 'CANCELLED')).error).toEqual(expect.any(String));
    asSession(null);
    expect((await setStatus(job.id, 'CANCELLED')).error).toEqual(expect.any(String));
    expect(await statusOf(job.id)).toBe('OPEN');
  });
});

describe('Equivalence partitioning (EP) — invalid status requests (FR-34)', () => {
  test('TC-M5-87: jobId "abc" is refused with a message; no job changed', async () => {
    const job = await createJob(emp.user.id);
    const res = await setStatus('abc', 'CANCELLED');
    expect(res.error).toEqual(expect.any(String));
    expect(await statusOf(job.id)).toBe('OPEN');
  });

  test('TC-M5-114: a random UUID that matches no job is refused with a message', async () => {
    const job = await createJob(emp.user.id);
    const res = await setStatus('7d2c1b9e-4f3a-4c1d-9e8f-0a1b2c3d4e5f', 'CANCELLED');
    expect(res.error).toEqual(expect.any(String));
    expect(await statusOf(job.id)).toBe('OPEN');
  });

  test('TC-M5-115: status "DELETED" is refused with a message; status stays OPEN', async () => {
    const job = await createJob(emp.user.id);
    const res = await setStatus(job.id, 'DELETED');
    expect(res.error).toEqual(expect.any(String));
    expect(await statusOf(job.id)).toBe('OPEN');
  });
});

describe('State transition (ST) — job status (BR-10, FR-33, FR-34, FR-67, FR-70)', () => {
  test('TC-M5-73: owner OPEN → CANCELLED succeeds with a success message', async () => {
    const job = await createJob(emp.user.id);
    const res = await setStatus(job.id, 'CANCELLED');
    expect(res.success).toEqual(expect.any(String));
    expect(await statusOf(job.id)).toBe('CANCELLED');
  });

  test('TC-M5-74: owner CANCELLED → OPEN succeeds with a success message', async () => {
    const job = await createJob(emp.user.id, { status: 'CANCELLED' });
    const res = await setStatus(job.id, 'OPEN');
    expect(res.success).toEqual(expect.any(String));
    expect(await statusOf(job.id)).toBe('OPEN');
  });

  test('TC-M5-75: accepting a PENDING application moves the OPEN job to IN_PROGRESS', async () => {
    const job = await createJob(emp.user.id);
    const w = await createWorker();
    const app = await createApplication(job.id, w.profile.id, 'PENDING');
    const res = await updateApplicationStatus(undefined, form({ applicationId: app.id, status: 'ACCEPTED' }));
    expect(res.success).toEqual(expect.any(String));
    expect(await statusOf(job.id)).toBe('IN_PROGRESS');
  });

  test('TC-M5-76: owner IN_PROGRESS → COMPLETED succeeds with a success message', async () => {
    const job = await createJob(emp.user.id, { status: 'IN_PROGRESS' });
    const res = await setStatus(job.id, 'COMPLETED');
    expect(res.success).toEqual(expect.any(String));
    expect(await statusOf(job.id)).toBe('COMPLETED');
  });

  test('TC-M5-77: owner IN_PROGRESS → OPEN succeeds with a success message', async () => {
    const job = await createJob(emp.user.id, { status: 'IN_PROGRESS' });
    const res = await setStatus(job.id, 'OPEN');
    expect(res.success).toEqual(expect.any(String));
    expect(await statusOf(job.id)).toBe('OPEN');
  });

  test('TC-M5-78: owner OPEN → COMPLETED and OPEN → IN_PROGRESS are both refused; stays OPEN', async () => {
    const job = await createJob(emp.user.id);
    expect((await setStatus(job.id, 'COMPLETED')).error).toEqual(expect.any(String));
    expect((await setStatus(job.id, 'IN_PROGRESS')).error).toEqual(expect.any(String));
    expect(await statusOf(job.id)).toBe('OPEN');
  });

  test('TC-M5-79: owner CANCELLED → COMPLETED and → IN_PROGRESS are both refused; stays CANCELLED', async () => {
    const job = await createJob(emp.user.id, { status: 'CANCELLED' });
    expect((await setStatus(job.id, 'COMPLETED')).error).toEqual(expect.any(String));
    expect((await setStatus(job.id, 'IN_PROGRESS')).error).toEqual(expect.any(String));
    expect(await statusOf(job.id)).toBe('CANCELLED');
  });

  test('TC-M5-80: owner IN_PROGRESS → CANCELLED is refused; stays IN_PROGRESS', async () => {
    const job = await createJob(emp.user.id, { status: 'IN_PROGRESS' });
    expect((await setStatus(job.id, 'CANCELLED')).error).toEqual(expect.any(String));
    expect(await statusOf(job.id)).toBe('IN_PROGRESS');
  });

  test('TC-M5-81: owner COMPLETED → OPEN, CANCELLED, IN_PROGRESS are all refused; stays COMPLETED', async () => {
    const job = await createJob(emp.user.id, { status: 'COMPLETED' });
    for (const s of ['OPEN', 'CANCELLED', 'IN_PROGRESS']) {
      expect((await setStatus(job.id, s)).error).toEqual(expect.any(String));
    }
    expect(await statusOf(job.id)).toBe('COMPLETED');
  });

  test('TC-M5-82: admin may set OPEN → COMPLETED and CANCELLED → IN_PROGRESS', async () => {
    const open = await createJob(emp.user.id);
    const cancelled = await createJob(emp.user.id, { status: 'CANCELLED' });
    const a = await createAdmin();
    asSession(a.session);
    expect((await setStatus(open.id, 'COMPLETED')).success).toEqual(expect.any(String));
    expect((await setStatus(cancelled.id, 'IN_PROGRESS')).success).toEqual(expect.any(String));
    expect(await statusOf(open.id)).toBe('COMPLETED');
    expect(await statusOf(cancelled.id)).toBe('IN_PROGRESS');
  });

  test.skip('TC-M5-113: admin COMPLETED → OPEN — pending Q-12', () => {});

  test('TC-M5-91: on a COMPLETED job the owner cannot change a PENDING application to REJECTED', async () => {
    const job = await createJob(emp.user.id, { status: 'COMPLETED' });
    const w1 = await createWorker();
    const w2 = await createWorker();
    await createApplication(job.id, w1.profile.id, 'ACCEPTED');
    const pending = await createApplication(job.id, w2.profile.id, 'PENDING');
    const res = await updateApplicationStatus(undefined, form({ applicationId: pending.id, status: 'REJECTED' }));
    expect(res.error).toEqual(expect.any(String));
    expect(await appStatus(pending.id)).toBe('PENDING');
  });

  test('TC-M5-116: on a COMPLETED job the worker of a PENDING application cannot withdraw it', async () => {
    const job = await createJob(emp.user.id, { status: 'COMPLETED' });
    const w1 = await createWorker();
    const w2 = await createWorker();
    await createApplication(job.id, w1.profile.id, 'ACCEPTED');
    const pending = await createApplication(job.id, w2.profile.id, 'PENDING');
    asSession(w2.session);
    const res = await withdrawApplication(undefined, form({ applicationId: pending.id }));
    expect(res.error).toEqual(expect.any(String));
    expect(await appStatus(pending.id)).toBe('PENDING');
  });

  test('TC-M5-93: owner edits an OPEN job (title, 20 days × 1000); budget 20000, status still OPEN', async () => {
    const job = await createJob(emp.user.id);
    const fd = jobForm({ title: 'Fix bathroom tap and sink', totalDays: '20', salaryPerDay: '1000' });
    fd.set('jobId', job.id);
    const { redirect } = await callRedirecting(() => updateJob(undefined, fd));
    expect(redirect).toEqual(expect.any(String));
    const saved = await db.job.findUnique({ where: { id: job.id } });
    expect(saved.title).toBe('Fix bathroom tap and sink');
    expect(Number(saved.budget)).toBe(20000);
    expect(saved.status).toBe('OPEN');
  });

  test('TC-M5-95: owner cannot edit a CANCELLED, an IN_PROGRESS or a COMPLETED job', async () => {
    for (const status of ['CANCELLED', 'IN_PROGRESS', 'COMPLETED']) {
      const job = await createJob(emp.user.id, { status });
      const fd = jobForm({ title: 'Changed title here' });
      fd.set('jobId', job.id);
      const { result } = await callRedirecting(() => updateJob(undefined, fd));
      expect(result?.error).toEqual(expect.any(String));
      const saved = await db.job.findUnique({ where: { id: job.id } });
      expect(saved.title).toBe(job.title);
      expect(saved.status).toBe(status);
    }
  });
});

describe('Use case (UC) — UC-05 post a job', () => {
  test('TC-M5-67: saved row is OPEN with shift details in their own typed columns and the description unchanged', async () => {
    const description = 'Two rooms need two coats of white emulsion paint.';
    await post({ workHours: '6', startDate: '2027-06-15', startTime: '08:30', totalDays: '4', salaryPerDay: '1200', description });
    const [job] = await jobsOf(emp.user.id);
    expect(job.status).toBe('OPEN');
    expect(job.workHours).toBe(6);
    expect(job.startDate.toISOString().slice(0, 10)).toBe('2027-06-15');
    expect(job.startTime).toBe('08:30');
    expect(job.totalDays).toBe(4);
    expect(Number(job.salaryPerDay)).toBe(1200);
    expect(job.description).toBe(description);
  });
});

describe('Error guessing (EG) — impossible dates, decimals, database failure', () => {
  test('TC-M5-58: start date 2027-02-30 is rejected with a start-date message; nothing saved', async () => {
    const { result } = await post({ startDate: '2027-02-30' });
    expect(result?.error).toBe(FIX);
    expect(result?.fieldErrors?.startDate).toEqual(expect.any(String));
    expect(await jobsOf(emp.user.id)).toHaveLength(0);
  });

  test('TC-M5-107: start date 2027-13-01 is rejected with a start-date message; nothing saved', async () => {
    const { result } = await post({ startDate: '2027-13-01' });
    expect(result?.error).toBe(FIX);
    expect(result?.fieldErrors?.startDate).toEqual(expect.any(String));
    expect(await jobsOf(emp.user.id)).toHaveLength(0);
  });

  test.skip('TC-M5-64: salaryPerDay 500.10 × 3 days — pending Q-16', () => {});

  test('TC-M5-89: when the database write fails, updateJobStatus returns an error message and does not throw', async () => {
    const job = await createJob(emp.user.id);
    vi.spyOn(db.job, 'update').mockRejectedValueOnce(Object.assign(new Error('simulated write failure'), { code: 'P1001' }));
    let res;
    let thrown;
    try { res = await setStatus(job.id, 'CANCELLED'); } catch (e) { thrown = e; }
    expect(thrown?.message).toBeUndefined();
    expect(res?.error).toEqual(expect.any(String));
  });
});
