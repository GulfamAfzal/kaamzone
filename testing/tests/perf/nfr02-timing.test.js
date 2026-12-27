// NFR-02: posting a job and submitting an application complete in under 2 s for a single user.
// Server-side timing of the real server actions against the real database (only the session is stubbed).
// Run from testing/: DATABASE_URL=<perf db> npx vitest run --config tests/perf/vitest.perf.config.mjs
import { test, expect, vi, afterAll } from 'vitest';
import { writeFileSync, mkdirSync } from 'node:fs';
import { db, createEmployer, createWorker, createJob, jobForm, form, cleanup } from '../integration/helpers/fixtures.js';

vi.mock('../../../auth.js', () => ({ auth: vi.fn() }));
vi.mock('next/cache', () => ({ revalidatePath: vi.fn() }));
vi.mock('next/navigation', () => ({ redirect: vi.fn((u) => { throw new Error(`NEXT_REDIRECT:${u}`); }), notFound: vi.fn() }));
const { auth } = await import('../../../auth.js');
const { createJob: postJob } = await import('../../../lib/actions/job-actions.js');
const { applyForJob } = await import('../../../lib/actions/application-actions.js');

const RUNS = 10;
const results = {};
const timeIt = async (fn) => { const t = performance.now(); try { await fn(); } catch (e) { if (!String(e.message).startsWith('NEXT_REDIRECT')) throw e; } return performance.now() - t; };
const summary = (ms) => { const s = [...ms].sort((a, b) => a - b); return { n: s.length, avgMs: +(s.reduce((t, x) => t + x, 0) / s.length).toFixed(1), maxMs: +s.at(-1).toFixed(1) }; };
afterAll(async () => {
  mkdirSync(new URL('../../evidence/RUN-104/', import.meta.url), { recursive: true });
  writeFileSync(new URL('../../evidence/RUN-104/nfr02-actions.json', import.meta.url), JSON.stringify(results, null, 2));
  await cleanup(); await db.$disconnect();
});

test('NFR-02: post a job (createJob) completes in under 2 s', async () => {
  const emp = await createEmployer();
  auth.mockResolvedValue(emp.session);
  const ms = [];
  for (let i = 0; i < RUNS; i++) ms.push(await timeIt(() => postJob(undefined, jobForm({ title: `Timing job ${i}` }))));
  expect(await db.job.count({ where: { clientId: emp.user.id } })).toBe(RUNS);
  results.createJob = summary(ms);
  expect(results.createJob.maxMs).toBeLessThan(2000);
});

test('NFR-02: submit an application (applyForJob) completes in under 2 s', async () => {
  const emp = await createEmployer();
  const ms = [];
  for (let i = 0; i < RUNS; i++) {
    const job = await createJob(emp.user.id);
    const worker = await createWorker();
    auth.mockResolvedValue(worker.session);
    ms.push(await timeIt(() => applyForJob(undefined, form({ jobId: job.id, message: 'I am available and experienced for this job.' }))));
    expect(await db.application.count({ where: { jobId: job.id } })).toBe(1);
  }
  results.applyForJob = summary(ms);
  expect(results.applyForJob.maxMs).toBeLessThan(2000);
});
