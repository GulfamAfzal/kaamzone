// Unit tests for toggleSavedJob (M8, FR-48, FR-50). Expected results come from the SRS via
// testing/3-design/M8-saved-jobs.md; collaborators (db, auth, next/*) are mocked.
// saved-actions.js imports '@/auth.js' and '@/lib/db.js'; those ids are mocked as written.
import { describe, test, expect, vi, beforeEach } from 'vitest';

vi.mock('@/lib/db.js', () => ({
  db: {
    job: { findUnique: vi.fn() },
    savedJob: { findUnique: vi.fn(), create: vi.fn(), delete: vi.fn() },
  },
}));
vi.mock('@/auth.js', () => ({ auth: vi.fn() }));
vi.mock('next/cache', () => ({ revalidatePath: vi.fn() }));
vi.mock('next/navigation', () => ({
  redirect: vi.fn((url) => { throw new Error(`NEXT_REDIRECT:${url}`); }),
}));

const { db } = await import('@/lib/db.js');
const { auth } = await import('@/auth.js');
const { toggleSavedJob } = await import('../../../lib/actions/saved-actions.js');

const JOB_ID = '33333333-3333-4333-8333-333333333333';

beforeEach(() => {
  vi.clearAllMocks();
  db.job.findUnique.mockResolvedValue({ id: JOB_ID });
  db.savedJob.findUnique.mockResolvedValue(null);
  db.savedJob.create.mockResolvedValue({ userId: 'u', jobId: JOB_ID });
});

function expectRefused(res) {
  expect(res.error).toEqual(expect.any(String));
  expect(res.error.length).toBeGreaterThan(0);
  expect(res.saved).toBeUndefined();
  expect(db.savedJob.create).not.toHaveBeenCalled();
}

describe('Error guessing (EG) — malformed job ID', () => {
  test('TC-M8-16: worker saving "not-a-uuid" is refused with a message', async () => {
    auth.mockResolvedValue({ user: { id: 'user-worker-1', role: 'WORKER' } });
    expectRefused(await toggleSavedJob('not-a-uuid'));
  });
});

describe('Security (SEC) — only workers may save', () => {
  test('TC-M8-12: JOB_PROVIDER saving a valid job is refused with a message', async () => {
    auth.mockResolvedValue({ user: { id: 'user-emp-1', role: 'JOB_PROVIDER' } });
    expectRefused(await toggleSavedJob(JOB_ID));
  });

  test('TC-M8-13: ADMIN saving a valid job is refused with a message', async () => {
    auth.mockResolvedValue({ user: { id: 'user-admin-1', role: 'ADMIN' } });
    expectRefused(await toggleSavedJob(JOB_ID));
  });

  test('TC-M8-14: no session saving a valid job is refused with a message', async () => {
    auth.mockResolvedValue(null);
    expectRefused(await toggleSavedJob(JOB_ID));
  });
});
