// WB-202: white-box path tests for applyForJob (lib/actions/application-actions.js).
// One test per independent path (testing/3-design/M7-WB-202-apply-for-job.md).
// Expected results come from the SRS (UC-08 Table 26, FR-40 to FR-44, VR-40), not from the code.
import { describe, test, expect, vi, beforeEach } from 'vitest';

const h = vi.hoisted(() => ({
  db: {
    workerProfile: { findUnique: vi.fn() },
    job: { findUnique: vi.fn() },
    application: { findUnique: vi.fn(), create: vi.fn() },
  },
  auth: vi.fn(),
  revalidatePath: vi.fn(),
  // P6 only: makes the schema's safeParse return a failure with no field errors.
  forceEmptyZodFailure: { on: false },
}));

vi.mock('../../../lib/db.js', () => ({ db: h.db }));
vi.mock('../../../auth.js', () => ({ auth: h.auth }));
vi.mock('next/cache', () => ({ revalidatePath: h.revalidatePath }));
vi.mock('next/navigation', () => ({
  redirect: vi.fn((url) => { throw new Error(`NEXT_REDIRECT ${url}`); }),
}));
// Wraps z.object so path P6 (the "Invalid input data." fallback) can be forced.
// With the flag off the real Zod schema is used unchanged.
vi.mock('zod', async (importOriginal) => {
  const actual = await importOriginal();
  const object = (...args) => {
    const schema = actual.z.object(...args);
    const real = schema.safeParse.bind(schema);
    schema.safeParse = (data) =>
      h.forceEmptyZodFailure.on
        ? { success: false, error: { flatten: () => ({ formErrors: [], fieldErrors: {} }) } }
        : real(data);
    return schema;
  };
  return { ...actual, z: { ...actual.z, object } };
});

const { applyForJob } = await import('../../../lib/actions/application-actions.js');

const JOB_ID = '3f1c2b9e-8d4a-4c6e-9b1f-2a7d5e8c0f13';
const USER_ID = 'user-worker-1';
const PROFILE_ID = 'profile-worker-1';
const NOTE = 'I have five years of plumbing experience in Lahore.'; // 51 chars

const form = (fields) => {
  const fd = new FormData();
  for (const [k, v] of Object.entries(fields)) fd.append(k, v);
  return fd;
};
const validForm = () => form({ jobId: JOB_ID, message: NOTE });
const workerSession = () => ({ user: { id: USER_ID, role: 'WORKER' } });

// Happy-path defaults; each test overrides the collaborator that forces its path.
beforeEach(() => {
  vi.clearAllMocks();
  h.forceEmptyZodFailure.on = false;
  h.auth.mockResolvedValue(workerSession());
  h.db.workerProfile.findUnique.mockResolvedValue({ id: PROFILE_ID, userId: USER_ID });
  h.db.job.findUnique.mockResolvedValue({ id: JOB_ID, status: 'OPEN' });
  h.db.application.findUnique.mockResolvedValue(null);
  h.db.application.create.mockResolvedValue({ id: 'app-1', status: 'PENDING' });
  vi.spyOn(console, 'error').mockImplementation(() => {});
});

const expectNothingSaved = () => expect(h.db.application.create).not.toHaveBeenCalled();

describe('WB-202 applyForJob independent paths', () => {
  test('TC-M7-201 P1: no session is refused (UC-08 A1)', async () => {
    h.auth.mockResolvedValue(null);
    const res = await applyForJob(null, validForm());
    expect(res.success).toBeUndefined();
    expect(typeof res.error).toBe('string');
    expect(res.error.length).toBeGreaterThan(0);
    expect(h.db.workerProfile.findUnique).not.toHaveBeenCalled();
    expectNothingSaved();
  });

  test('TC-M7-202 P2: session without a user id is refused (UC-08 A1)', async () => {
    h.auth.mockResolvedValue({ user: { role: 'WORKER' } });
    const res = await applyForJob(null, validForm());
    expect(res.success).toBeUndefined();
    expect(typeof res.error).toBe('string');
    expect(res.error.length).toBeGreaterThan(0);
    expect(h.db.workerProfile.findUnique).not.toHaveBeenCalled();
    expectNothingSaved();
  });

  test('TC-M7-203 P3: signed-in JOB_PROVIDER is refused (UC-08 A1)', async () => {
    h.auth.mockResolvedValue({ user: { id: 'user-emp-1', role: 'JOB_PROVIDER' } });
    const res = await applyForJob(null, validForm());
    expect(res.success).toBeUndefined();
    expect(typeof res.error).toBe('string');
    expect(res.error.length).toBeGreaterThan(0);
    expect(h.db.workerProfile.findUnique).not.toHaveBeenCalled();
    expectNothingSaved();
  });

  test('TC-M7-204 P4: worker without a profile gets the UC-08 A2 message', async () => {
    h.db.workerProfile.findUnique.mockResolvedValue(null);
    const res = await applyForJob(null, validForm());
    expect(res).toEqual({ error: 'Please complete your worker profile before applying.' });
    expect(h.db.workerProfile.findUnique).toHaveBeenCalledWith({ where: { userId: USER_ID } });
    expect(h.db.job.findUnique).not.toHaveBeenCalled();
    expectNothingSaved();
  });

  test('TC-M7-205 P5: invalid cover note or job ID shows a validation message (UC-08 A3, VR-40)', async () => {
    const shortNote = await applyForJob(null, form({ jobId: JOB_ID, message: 'abcdefghi' })); // 9 chars
    expect(shortNote.success).toBeUndefined();
    expect(typeof shortNote.error).toBe('string');
    expect(shortNote.error.length).toBeGreaterThan(0);

    const badId = await applyForJob(null, form({ jobId: '123', message: NOTE }));
    expect(badId.success).toBeUndefined();
    expect(typeof badId.error).toBe('string');
    expect(badId.error.length).toBeGreaterThan(0);

    // Validation (step 4) happens before the job lookup (step 5).
    expect(h.db.job.findUnique).not.toHaveBeenCalled();
    expectNothingSaved();
  });

  test('TC-M7-206 P6: validation failure with no field message still refuses (UC-08 A3)', async () => {
    h.forceEmptyZodFailure.on = true;
    const res = await applyForJob(null, validForm());
    expect(res.success).toBeUndefined();
    expect(typeof res.error).toBe('string');
    expect(res.error.length).toBeGreaterThan(0);
    expect(h.db.job.findUnique).not.toHaveBeenCalled();
    expectNothingSaved();
  });

  test('TC-M7-207 P7: unknown job ID is refused (UC-08 A4)', async () => {
    h.db.job.findUnique.mockResolvedValue(null);
    const res = await applyForJob(null, validForm());
    expect(res.success).toBeUndefined();
    expect(typeof res.error).toBe('string');
    expect(res.error.length).toBeGreaterThan(0);
    expect(h.db.job.findUnique).toHaveBeenCalledWith({ where: { id: JOB_ID } });
    expect(h.db.application.findUnique).not.toHaveBeenCalled();
    expectNothingSaved();
  });

  test('TC-M7-208 P8: job not OPEN gets the FR-42 message (UC-08 A4)', async () => {
    h.db.job.findUnique.mockResolvedValue({ id: JOB_ID, status: 'CANCELLED' });
    const res = await applyForJob(null, validForm());
    expect(res).toEqual({ error: 'This job is no longer accepting applications.' });
    expect(h.db.application.findUnique).not.toHaveBeenCalled();
    expectNothingSaved();
  });

  test('TC-M7-209 P9: existing PENDING application gets the FR-43 message (UC-08 A5)', async () => {
    h.db.application.findUnique.mockResolvedValue({ id: 'app-0', status: 'PENDING' });
    const res = await applyForJob(null, validForm());
    expect(res).toEqual({ error: 'You have already applied to this job.' });
    expect(h.db.application.findUnique).toHaveBeenCalledWith({
      where: { jobId_workerId: { jobId: JOB_ID, workerId: PROFILE_ID } },
    });
    expectNothingSaved();
  });

  test('TC-M7-210 P10: existing WITHDRAWN application gets the FR-43 message (UC-08 A5)', async () => {
    h.db.application.findUnique.mockResolvedValue({ id: 'app-0', status: 'WITHDRAWN' });
    const res = await applyForJob(null, validForm());
    expectNothingSaved();
    expect(res).toEqual({ error: 'You have already applied to this job.' });
  });

  test('TC-M7-211 P11: unique-key race (P2002) gets the FR-43 message (UC-08 A5, BR-04)', async () => {
    h.db.application.create.mockRejectedValue(Object.assign(new Error('Unique constraint failed'), { code: 'P2002' }));
    const res = await applyForJob(null, validForm());
    expect(res).toEqual({ error: 'You have already applied to this job.' });
    expect(h.revalidatePath).not.toHaveBeenCalled();
  });

  test('TC-M7-212 P12: other database error gets the UC-08 A6 message', async () => {
    h.db.application.create.mockRejectedValue(Object.assign(new Error('Connection lost'), { code: 'P1001' }));
    const res = await applyForJob(null, validForm());
    expect(res).toEqual({ error: 'Failed to submit application. Please try again.' });
    expect(h.revalidatePath).not.toHaveBeenCalled();
  });

  test('TC-M7-213 P13: valid application is saved as PENDING with the UC-08 success message', async () => {
    const res = await applyForJob(null, validForm());
    expect(res).toEqual({ success: 'Application submitted successfully!' });
    // FR-44: exactly one new PENDING row; the applicant count is _count of these rows, so it rises by one.
    expect(h.db.application.create).toHaveBeenCalledTimes(1);
    expect(h.db.application.create).toHaveBeenCalledWith({
      data: { jobId: JOB_ID, workerId: PROFILE_ID, message: NOTE, status: 'PENDING' },
    });
    // UC-08 postcondition: the application appears on the worker dashboard.
    expect(h.revalidatePath).toHaveBeenCalledWith('/dashboard/worker');
  });
});
