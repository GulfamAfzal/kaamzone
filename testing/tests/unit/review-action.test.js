// Unit tests for submitReview (M7, FR-71, VR-41). Expected results come from the SRS via
// testing/3-design/M7-applications.md; collaborators (db, auth, next/*) are mocked.
// review-actions.js imports '@/auth.js' and '@/lib/db.js'; those ids are mocked as written.
import { describe, test, expect, vi, beforeEach } from 'vitest';

vi.mock('@/lib/db.js', () => ({
  db: { application: { findUnique: vi.fn() }, review: { create: vi.fn() } },
}));
vi.mock('@/auth.js', () => ({ auth: vi.fn() }));
// '@/lib/forms.js' is not a collaborator to fake: route the alias to the real helper.
vi.mock('@/lib/forms.js', () => import('../../../lib/forms.js'));
vi.mock('next/cache', () => ({ revalidatePath: vi.fn() }));
vi.mock('next/navigation', () => ({
  redirect: vi.fn((url) => { throw new Error(`NEXT_REDIRECT:${url}`); }),
}));

const { db } = await import('@/lib/db.js');
const { auth } = await import('@/auth.js');
const { submitReview } = await import('../../../lib/actions/review-actions.js');

const APP_ID = '22222222-2222-4222-8222-222222222222';
const EMPLOYER = 'user-emp-1';
const WORKER = 'user-worker-1';

function form(fields) {
  const fd = new FormData();
  for (const [k, v] of Object.entries(fields)) if (v !== undefined) fd.set(k, v);
  return fd;
}

// The employer of a COMPLETED job reviews the ACCEPTED worker.
beforeEach(() => {
  vi.clearAllMocks();
  auth.mockResolvedValue({ user: { id: EMPLOYER, role: 'JOB_PROVIDER' } });
  db.application.findUnique.mockResolvedValue({
    id: APP_ID,
    status: 'ACCEPTED',
    job: { id: 'job-1', clientId: EMPLOYER, status: 'COMPLETED' },
    worker: { id: 'profile-1', userId: WORKER },
  });
  db.review.create.mockImplementation(async ({ data }) => ({ id: 'rev-1', ...data }));
});

const review = (fields) => submitReview(undefined, form({ applicationId: APP_ID, ...fields }));
const saved = () => db.review.create.mock.calls[0][0].data;

function expectRejected(res) {
  expect(res.error).toEqual(expect.any(String));
  expect(res.success).toBeUndefined();
  expect(db.review.create).not.toHaveBeenCalled();
}

describe('Equivalence partitioning (EP) — rating and comment classes', () => {
  test('TC-M7-70: rating 3.5 (not a whole number) is rejected', async () => {
    expectRejected(await review({ rating: '3.5' }));
  });

  test('TC-M7-71: missing rating is rejected', async () => {
    expectRejected(await review({ rating: '' }));
  });

  test('TC-M7-75: rating 4 with no comment is accepted and saved without a comment', async () => {
    const res = await review({ rating: '4' });
    expect(res.error).toBeUndefined();
    expect(res.success).toEqual(expect.any(String));
    expect(db.review.create).toHaveBeenCalledTimes(1);
    expect(saved().rating).toBe(4);
    expect(saved().comment ?? null).toBeNull();
  });
});

describe('Boundary value analysis (BVA) — rating 1 to 5, comment at most 500', () => {
  test('TC-M7-64: rating 0 is rejected', async () => {
    expectRejected(await review({ rating: '0' }));
  });

  test.each([
    ['TC-M7-65', 1],
    ['TC-M7-66', 2],
    ['TC-M7-67', 4],
    ['TC-M7-68', 5],
  ])('%s: rating %i is accepted and saved', async (_id, rating) => {
    const res = await review({ rating: String(rating) });
    expect(res.error).toBeUndefined();
    expect(res.success).toEqual(expect.any(String));
    expect(db.review.create).toHaveBeenCalledTimes(1);
    expect(saved().rating).toBe(rating);
  });

  test('TC-M7-69: rating 6 is rejected', async () => {
    expectRejected(await review({ rating: '6' }));
  });

  test.each([
    ['TC-M7-72', 499],
    ['TC-M7-73', 500],
  ])('%s: comment of %i chars is accepted and stored in full', async (_id, len) => {
    const comment = 'c'.repeat(len);
    const res = await review({ rating: '4', comment });
    expect(res.error).toBeUndefined();
    expect(res.success).toEqual(expect.any(String));
    expect(saved().comment).toBe(comment);
  });

  test('TC-M7-74: comment of 501 chars is rejected', async () => {
    expectRejected(await review({ rating: '4', comment: 'c'.repeat(501) }));
  });
});
