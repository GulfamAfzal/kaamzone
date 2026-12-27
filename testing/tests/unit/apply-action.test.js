// Unit tests for applyForJob (M7, UC-08). Expected results come from the SRS via
// testing/3-design/M7-applications.md; collaborators (db, auth, next/*) are mocked.
import { describe, test, expect, vi, beforeEach } from 'vitest';

vi.mock('../../../lib/db.js', () => ({
  db: {
    workerProfile: { findUnique: vi.fn() },
    job: { findUnique: vi.fn() },
    application: { findUnique: vi.fn(), create: vi.fn() },
  },
}));
vi.mock('../../../auth.js', () => ({ auth: vi.fn() }));
vi.mock('next/cache', () => ({ revalidatePath: vi.fn() }));
vi.mock('next/navigation', () => ({
  redirect: vi.fn((url) => { throw new Error(`NEXT_REDIRECT:${url}`); }),
  notFound: vi.fn(() => { throw new Error('NEXT_NOT_FOUND'); }),
}));

const { db } = await import('../../../lib/db.js');
const { auth } = await import('../../../auth.js');
const { applyForJob } = await import('../../../lib/actions/application-actions.js');

const JOB_ID = '11111111-1111-4111-8111-111111111111';
const WORKER_USER = 'user-worker-1';
const PROFILE = { id: 'profile-1', userId: WORKER_USER };
const SUCCESS = 'Application submitted successfully!';

function form(fields) {
  const fd = new FormData();
  for (const [k, v] of Object.entries(fields)) fd.set(k, v);
  return fd;
}
const note = (n) => 'a'.repeat(n);

// Happy-path collaborators: signed-in worker with profile, OPEN job, not applied yet.
function arrangeValidWorker() {
  auth.mockResolvedValue({ user: { id: WORKER_USER, role: 'WORKER' } });
  db.workerProfile.findUnique.mockResolvedValue(PROFILE);
  db.job.findUnique.mockResolvedValue({ id: JOB_ID, status: 'OPEN' });
  db.application.findUnique.mockResolvedValue(null);
  db.application.create.mockImplementation(async ({ data }) => ({ id: 'app-1', ...data }));
}

beforeEach(() => {
  vi.clearAllMocks();
  arrangeValidWorker();
});

describe('Decision table (DT) — who may apply', () => {
  test('TC-M7-01: no session is refused with an error and nothing is created', async () => {
    auth.mockResolvedValue(null);
    const res = await applyForJob(undefined, form({ jobId: JOB_ID, message: note(50) }));
    expect(res.error).toEqual(expect.any(String)); // exact text pending Q-27
    expect(res.success).toBeUndefined();
    expect(db.application.create).not.toHaveBeenCalled();
  });

  test('TC-M7-02: JOB_PROVIDER session is refused with an error and nothing is created', async () => {
    auth.mockResolvedValue({ user: { id: 'user-emp-1', role: 'JOB_PROVIDER' } });
    const res = await applyForJob(undefined, form({ jobId: JOB_ID, message: note(50) }));
    expect(res.error).toEqual(expect.any(String)); // exact text pending Q-27
    expect(res.success).toBeUndefined();
    expect(db.application.create).not.toHaveBeenCalled();
  });

  test('TC-M7-03: ADMIN session is refused with an error and nothing is created', async () => {
    auth.mockResolvedValue({ user: { id: 'user-admin-1', role: 'ADMIN' } });
    const res = await applyForJob(undefined, form({ jobId: JOB_ID, message: note(50) }));
    expect(res.error).toEqual(expect.any(String)); // exact text pending Q-27
    expect(res.success).toBeUndefined();
    expect(db.application.create).not.toHaveBeenCalled();
  });

  test('TC-M7-04: worker without a profile gets the SRS profile message', async () => {
    db.workerProfile.findUnique.mockResolvedValue(null);
    const res = await applyForJob(undefined, form({ jobId: JOB_ID, message: note(50) }));
    expect(res).toEqual({ error: 'Please complete your worker profile before applying.' });
    expect(db.application.create).not.toHaveBeenCalled();
  });
});

describe('Equivalence partitioning (EP) — cover note and job ID', () => {
  test('TC-M7-16: empty or missing cover note is rejected', async () => {
    const empty = await applyForJob(undefined, form({ jobId: JOB_ID, message: '' }));
    expect(empty.error).toEqual(expect.any(String));
    expect(empty.success).toBeUndefined();

    const missing = await applyForJob(undefined, form({ jobId: JOB_ID }));
    expect(missing.error).toEqual(expect.any(String));
    expect(missing.success).toBeUndefined();

    expect(db.application.create).not.toHaveBeenCalled();
  });

  test('TC-M7-18: jobId "123" is rejected before the job is looked up', async () => {
    const res = await applyForJob(undefined, form({ jobId: '123', message: note(50) }));
    expect(res.error).toEqual(expect.any(String));
    expect(res.success).toBeUndefined();
    expect(db.job.findUnique).not.toHaveBeenCalled();
    expect(db.application.create).not.toHaveBeenCalled();
  });
});

describe('Boundary value analysis (BVA) — cover note 10 to 500 characters', () => {
  test('TC-M7-10: cover note of 9 chars is rejected', async () => {
    const res = await applyForJob(undefined, form({ jobId: JOB_ID, message: 'abcdefghi' }));
    expect(res.error).toEqual(expect.any(String));
    expect(res.success).toBeUndefined();
    expect(db.application.create).not.toHaveBeenCalled();
  });

  test.each([
    ['TC-M7-11', 10],
    ['TC-M7-12', 11],
    ['TC-M7-13', 499],
  ])('%s: cover note of %i chars is accepted', async (_id, len) => {
    const res = await applyForJob(undefined, form({ jobId: JOB_ID, message: note(len) }));
    expect(res).toEqual({ success: SUCCESS });
    expect(db.application.create).toHaveBeenCalledTimes(1);
  });

  test('TC-M7-14: cover note of exactly 500 chars is accepted and stored in full', async () => {
    const msg = note(500);
    const res = await applyForJob(undefined, form({ jobId: JOB_ID, message: msg }));
    expect(res).toEqual({ success: SUCCESS });
    expect(db.application.create).toHaveBeenCalledTimes(1);
    expect(db.application.create.mock.calls[0][0].data.message).toBe(msg);
  });

  test('TC-M7-15: cover note of 501 chars is rejected', async () => {
    const res = await applyForJob(undefined, form({ jobId: JOB_ID, message: note(501) }));
    expect(res.error).toEqual(expect.any(String));
    expect(res.success).toBeUndefined();
    expect(db.application.create).not.toHaveBeenCalled();
  });
});

describe('Use case (UC) — UC-08 A6 database failure', () => {
  test('TC-M7-28: non-unique-key database error gives the SRS failure message', async () => {
    db.application.create.mockRejectedValue(Object.assign(new Error('db down'), { code: 'P1001' }));
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const res = await applyForJob(undefined, form({ jobId: JOB_ID, message: note(50) }));
    spy.mockRestore();
    expect(res).toEqual({ error: 'Failed to submit application. Please try again.' });
  });
});

describe('Error guessing (EG) — spaces in the cover note', () => {
  test.skip('TC-M7-17: cover note of 12 spaces only (pending Q-23: do outer spaces count toward 10-500?)', async () => {
    const res = await applyForJob(undefined, form({ jobId: JOB_ID, message: ' '.repeat(12) }));
    expect(res.error).toEqual(expect.any(String));
    expect(db.application.create).not.toHaveBeenCalled();
  });

  test.skip('TC-M7-86: cover note "  abcdefghi  " (pending Q-23: do outer spaces count toward 10-500?)', async () => {
    await applyForJob(undefined, form({ jobId: JOB_ID, message: '  abcdefghi  ' }));
  });
});
