// Integration tests for server-side permission checks (M2, FR-16, NFR-05) against the real database.
// Sessions come from a mocked auth(); every refused call is checked in the database as well.
import { describe, test, expect, vi, beforeEach, afterAll } from 'vitest';
import { db, createEmployer, createWorker, createJob, createApplication, jobForm, form, callRedirecting, cleanup } from './helpers/fixtures.js';

vi.mock('../../../auth.js', () => ({ auth: vi.fn() }));
vi.mock('next/cache', () => ({ revalidatePath: vi.fn() }));
vi.mock('next/navigation', () => ({ redirect: vi.fn((url) => { throw new Error(`NEXT_REDIRECT:${url}`); }) }));

const { auth } = await import('../../../auth.js');
const { createJob: createJobAction, updateJobStatus } = await import('../../../lib/actions/job-actions.js');
const { applyForJob, updateApplicationStatus, withdrawApplication } = await import('../../../lib/actions/application-actions.js');

const asSession = (s) => auth.mockResolvedValue(s);
let empA;
let worker;

beforeEach(async () => {
  vi.clearAllMocks();
  empA = await createEmployer();
  worker = await createWorker();
});
afterAll(async () => { await cleanup(); await db.$disconnect(); });

describe('Security (SEC) — server action guards (FR-16, NFR-05)', () => {
  test('TC-M2-23: rule 1, no session calling createJob is refused; no Job row', async () => {
    asSession(null);
    const before = await db.job.count();
    const { result } = await callRedirecting(() => createJobAction(undefined, jobForm({ title: 'Guard test no session' })));
    expect(result.error).toEqual(expect.any(String));
    expect(await db.job.count()).toBe(before);
  });

  test('TC-M2-24: rule 3, worker session calling createJob is refused; no Job row', async () => {
    asSession(worker.session);
    const { result } = await callRedirecting(() => createJobAction(undefined, jobForm()));
    expect(result.error).toEqual(expect.any(String));
    expect(await db.job.count({ where: { clientId: worker.user.id } })).toBe(0);
  });

  test('TC-M2-28: rule 4, employer B cannot cancel employer A\'s OPEN job', async () => {
    const job = await createJob(empA.user.id);
    asSession((await createEmployer()).session);
    const res = await updateJobStatus(undefined, form({ jobId: job.id, status: 'CANCELLED' }));
    expect(res.error).toEqual(expect.any(String));
    expect((await db.job.findUnique({ where: { id: job.id } })).status).toBe('OPEN');
  });

  test('TC-M2-29: rule 3, employer session calling applyForJob is refused; no Application row', async () => {
    const job = await createJob(empA.user.id);
    asSession(empA.session);
    const res = await applyForJob(undefined, form({ jobId: job.id, message: 'a'.repeat(50) }));
    expect(res.error).toEqual(expect.any(String));
    expect(await db.application.count({ where: { jobId: job.id } })).toBe(0);
  });

  test('TC-M2-31: rule 4, employer B cannot accept an application to A\'s job; application and job unchanged', async () => {
    const job = await createJob(empA.user.id);
    const app = await createApplication(job.id, worker.profile.id, 'PENDING');
    asSession((await createEmployer()).session);
    const res = await updateApplicationStatus(undefined, form({ applicationId: app.id, status: 'ACCEPTED' }));
    expect(res.error).toEqual(expect.any(String));
    expect((await db.application.findUnique({ where: { id: app.id } })).status).toBe('PENDING');
    expect((await db.job.findUnique({ where: { id: job.id } })).status).toBe('OPEN');
  });

  test('TC-M2-35: rule 4, worker B cannot withdraw worker A\'s application', async () => {
    const job = await createJob(empA.user.id);
    const app = await createApplication(job.id, worker.profile.id, 'PENDING');
    asSession((await createWorker()).session);
    const res = await withdrawApplication(undefined, form({ applicationId: app.id }));
    expect(res.error).toEqual(expect.any(String));
    expect((await db.application.findUnique({ where: { id: app.id } })).status).toBe('PENDING');
  });
});
