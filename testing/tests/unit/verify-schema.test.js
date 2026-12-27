// Unit tests for the rejection reason rule of reviewVerification (M11, FR-64).
// The action is called as a unit with an Administrator session; auth, the database
// and next/cache are mocked. "Profile unchanged" means no profile update was made.
import { describe, test, expect, vi, beforeEach } from 'vitest';

// admin-actions.js imports through the app's "@/" path alias (jsconfig.json),
// which the testing Vitest config does not define, so each "@/" import is mocked by name.
vi.mock('@/auth.js', () => ({ auth: vi.fn() }));
vi.mock('@/lib/db.js', () => ({
  db: { workerProfile: { update: vi.fn() }, clientProfile: { update: vi.fn() }, user: { update: vi.fn() } },
}));
vi.mock('@/lib/forms.js', () => import('../../../lib/forms.js'));
vi.mock('next/cache', () => ({ revalidatePath: vi.fn() }));

const { auth } = await import('@/auth.js');
const { db } = await import('@/lib/db.js');
const { reviewVerification } = await import('../../../lib/actions/admin-actions.js');

const PROFILE_ID = '11111111-1111-4111-8111-111111111111';

function rejectForm(reason) {
  const fd = new FormData();
  fd.set('kind', 'worker');
  fd.set('profileId', PROFILE_ID);
  fd.set('decision', 'reject');
  fd.set('reason', reason);
  return fd;
}

async function reject(reason) {
  return reviewVerification(undefined, rejectForm(reason));
}

function expectRefused(result) {
  expect(result).toHaveProperty('error');
  expect(db.workerProfile.update).not.toHaveBeenCalled();
  expect(db.clientProfile.update).not.toHaveBeenCalled();
}

function expectRejectedWith(result, reason) {
  expect(result).not.toHaveProperty('error');
  expect(result).toHaveProperty('success');
  expect(db.workerProfile.update).toHaveBeenCalledTimes(1);
  const { where, data } = db.workerProfile.update.mock.calls[0][0];
  expect(where).toEqual({ id: PROFILE_ID });
  expect(data.isVerified).toBe(false);
  expect(data.rejectionReason).toBe(reason);
  expect(data.rejectionReason).toHaveLength(reason.length);
}

beforeEach(() => {
  vi.clearAllMocks();
  auth.mockResolvedValue({ user: { id: 'admin-1', role: 'ADMIN' } });
  db.workerProfile.update.mockResolvedValue({ id: PROFILE_ID });
});

describe('M11 rejection reason: BVA', () => {
  test('TC-M11-22: 4-character reason "blur" (min-1) is refused', async () => {
    expectRefused(await reject('blur'));
  });
  test('TC-M11-23: 5-character reason "blurr" (min) is accepted and stored', async () => {
    expectRejectedWith(await reject('blurr'), 'blurr');
  });
  test('TC-M11-24: 6-character reason (min+1) is accepted and stored', async () => {
    expectRejectedWith(await reject('blurry'), 'blurry');
  });
  test('TC-M11-25: 299-character reason (max-1) is accepted with all 299 characters stored', async () => {
    const reason = 'r'.repeat(299);
    expectRejectedWith(await reject(reason), reason);
  });
  test('TC-M11-26: 300-character reason (max) is accepted with all 300 characters stored', async () => {
    const reason = 'r'.repeat(300);
    expectRejectedWith(await reject(reason), reason);
  });
  test('TC-M11-27: 301-character reason (max+1) is refused with a message that names the problem', async () => {
    const result = await reject('r'.repeat(301));
    expectRefused(result);
    // NFR-09: the message must name the problem (the reason's length limit).
    expect(result.error).toMatch(/reason/i);
    expect(result.error).toMatch(/300|too long|length|characters/i);
  });
});

describe('M11 rejection reason: EG', () => {
  test('TC-M11-29: reason of 7 spaces is refused (nothing left after trimming)', async () => {
    expectRefused(await reject('       '));
  });
});
