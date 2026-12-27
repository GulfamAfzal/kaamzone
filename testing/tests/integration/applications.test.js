// Integration tests for applying to a job (M7, UC-08) against the real MariaDB database.
// Only auth(), next/cache and next/navigation are mocked. Expected results: 3-design/M7-applications.md.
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

const NOTE = 'a'.repeat(50);
const CLOSED = 'This job is no longer accepting applications.';
const ALREADY = 'You have already applied to this job.';
const OK = 'Application submitted successfully!';
const apply = (jobId) => applyForJob(undefined, form({ jobId, message: NOTE }));

beforeEach(() => asSession(worker.session));

describe('Equivalence partitioning (EP) — job status classes (FR-42, BR-05)', () => {
  test('TC-M7-06: IN_PROGRESS job is refused with the closed message; no application', async () => {
    const job = await createJob(emp.user.id, { status: 'IN_PROGRESS' });
    expect(await apply(job.id)).toEqual({ error: CLOSED });
    expect(await appsOf(job.id)).toHaveLength(0);
  });

  test('TC-M7-07: COMPLETED job is refused with the closed message; no application', async () => {
    const job = await createJob(emp.user.id, { status: 'COMPLETED' });
    expect(await apply(job.id)).toEqual({ error: CLOSED });
    expect(await appsOf(job.id)).toHaveLength(0);
  });

  test('TC-M7-19: a well-formed UUID that matches no job is refused with an error; no application', async () => {
    const res = await apply('7d2c1b9e-4f3a-4c1d-9e8f-0a1b2c3d4e5f');
    expect(res.error).toEqual(expect.any(String)); // exact text pending Q-27
    expect(await db.application.count({ where: { workerId: worker.profile.id } })).toBe(0);
  });

  test('TC-M7-84: a job closed (CANCELLED) and then reopened (OPEN) accepts a new application', async () => {
    const job = await createJob(emp.user.id, { status: 'CANCELLED' });
    await db.job.update({ where: { id: job.id }, data: { status: 'OPEN' } });
    expect(await apply(job.id)).toEqual({ success: OK });
    const apps = await appsOf(job.id);
    expect(apps).toHaveLength(1);
    expect(apps[0].status).toBe('PENDING');
  });
});

describe('Decision table (DT) — who may apply (FR-40 to FR-43)', () => {
  test('TC-M7-05: rule R4, CANCELLED job is refused with the closed message; no application', async () => {
    const job = await createJob(emp.user.id, { status: 'CANCELLED' });
    expect(await apply(job.id)).toEqual({ error: CLOSED });
    expect(await appsOf(job.id)).toHaveLength(0);
  });

  test('TC-M7-08: rule R5, applying again while PENDING is refused; still exactly one row', async () => {
    const job = await createJob(emp.user.id);
    await createApplication(job.id, worker.profile.id, 'PENDING');
    expect(await apply(job.id)).toEqual({ error: ALREADY });
    expect(await appsOf(job.id)).toHaveLength(1);
  });

  test('TC-M7-09: rule R6, valid apply succeeds; one PENDING application; applicant count + 1', async () => {
    const job = await createJob(emp.user.id);
    const before = await db.application.count({ where: { jobId: job.id } });
    expect(await apply(job.id)).toEqual({ success: OK });
    const apps = await appsOf(job.id);
    expect(apps).toHaveLength(1);
    expect(apps[0].status).toBe('PENDING');
    expect(apps[0].workerId).toBe(worker.profile.id);
    expect(await db.application.count({ where: { jobId: job.id } })).toBe(before + 1);
  });
});

describe('Error guessing (EG) — duplicate applications at database level (BR-04, NFR-12)', () => {
  test('TC-M7-20: a second Application row with the same (jobId, workerId) fails on the unique key', async () => {
    const job = await createJob(emp.user.id);
    await createApplication(job.id, worker.profile.id);
    await expect(createApplication(job.id, worker.profile.id)).rejects.toMatchObject({ code: 'P2002' });
    expect(await appsOf(job.id)).toHaveLength(1);
  });

  test('TC-M7-21: two parallel applies give one success, one "already applied", and one row', async () => {
    const job = await createJob(emp.user.id);
    const results = await Promise.all([apply(job.id), apply(job.id)]);
    expect(results).toEqual(expect.arrayContaining([{ success: OK }, { error: ALREADY }]));
    expect(await appsOf(job.id)).toHaveLength(1);
  });
});
