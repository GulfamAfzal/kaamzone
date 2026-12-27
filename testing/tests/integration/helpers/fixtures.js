// Real-database fixtures for the integration tests (RUN-102).
// Every row created here belongs to a user whose e-mail starts with TAG, so
// cleanup() can remove exactly this run's data and never touches the base accounts.
import './env.js';
import { randomUUID } from 'node:crypto';
import { db } from '../../../../lib/db.js';

export { db };
export const TAG = `it102-${randomUUID().slice(0, 8)}`;
const digits = (n) => Array.from({ length: n }, () => Math.floor(Math.random() * 10)).join('');
const uid = () => randomUUID().slice(0, 8);

export async function createUser(role, extra = {}) {
  return db.user.create({
    data: { email: `${TAG}.${uid()}@test.kaamzone.local`, passwordHash: 'x-not-a-login', role, ...extra },
  });
}

export async function createEmployer() {
  const user = await createUser('JOB_PROVIDER');
  const profile = await db.clientProfile.create({
    data: {
      userId: user.id, fullName: 'Integ Employer', phoneNumber: `03${digits(9)}`, cnicNumber: digits(13),
      paymentType: 'JazzCash', accountNumber: `03${digits(9)}`, province: 'Punjab', district: 'Lahore', tehsil: 'Lahore City',
    },
  });
  return { user, profile, session: { user: { id: user.id, role: 'JOB_PROVIDER', email: user.email } } };
}

export async function createWorker() {
  const user = await createUser('WORKER');
  const profile = await db.workerProfile.create({
    data: {
      userId: user.id, fullName: 'Integ Worker', phoneNumber: `03${digits(9)}`, cnicNumber: digits(13),
      paymentType: 'JazzCash', accountNumber: `03${digits(9)}`, province: 'Punjab', district: 'Lahore', tehsil: 'Lahore City',
      skills: ['Plumbing'],
    },
  });
  return { user, profile, session: { user: { id: user.id, role: 'WORKER', email: user.email } } };
}

export async function createAdmin() {
  const user = await createUser('ADMIN');
  return { user, session: { user: { id: user.id, role: 'ADMIN', email: user.email } } };
}

export async function createJob(clientId, extra = {}) {
  return db.job.create({
    data: {
      clientId, title: 'Fix kitchen sink leak', category: 'Plumbing', province: 'Punjab', district: 'Lahore', tehsil: 'Lahore City',
      workHours: 8, startDate: new Date('2027-06-01T00:00:00Z'), startTime: '09:00', totalDays: 2, salaryPerDay: 1500, budget: 3000,
      urgency: 'Standard', description: 'Kitchen sink is leaking under the cabinet, needs a fix.', status: 'OPEN', ...extra,
    },
  });
}

export async function createApplication(jobId, workerId, status = 'PENDING') {
  return db.application.create({ data: { jobId, workerId, status, message: 'I can do this job well.' } });
}

// Valid job form (FR-29, VR-30 to VR-39). Start date is well in the future.
export function jobForm(overrides = {}) {
  const fields = {
    title: 'Paint two rooms', category: 'Construction', province: 'Punjab', district: 'Lahore', tehsil: 'Lahore City',
    workHours: '8', startDate: '2027-06-15', startTime: '09:00', totalDays: '3', salaryPerDay: '1500',
    urgency: 'Standard', description: 'Two rooms need two coats of white emulsion paint.', ...overrides,
  };
  return form(fields);
}

export function form(fields) {
  const fd = new FormData();
  for (const [k, v] of Object.entries(fields)) if (v !== undefined) fd.set(k, String(v));
  return fd;
}

// Calls an action that redirects on success; returns the redirect URL or the returned value.
export async function callRedirecting(fn) {
  try {
    return { result: await fn() };
  } catch (error) {
    const m = /^NEXT_REDIRECT:(.*)$/.exec(error?.message ?? '');
    if (m) return { redirect: m[1] };
    throw error;
  }
}

export async function cleanup(extraEmails = []) {
  const users = await db.user.findMany({
    where: { OR: [{ email: { startsWith: `${TAG}.` } }, { email: { in: extraEmails } }] },
    select: { id: true },
  });
  const ids = users.map((u) => u.id);
  if (!ids.length) return;
  const jobs = await db.job.findMany({ where: { clientId: { in: ids } }, select: { id: true } });
  const jobIds = jobs.map((j) => j.id);
  await db.review.deleteMany({ where: { OR: [{ jobId: { in: jobIds } }, { reviewerId: { in: ids } }, { targetId: { in: ids } }] } });
  await db.application.deleteMany({ where: { OR: [{ jobId: { in: jobIds } }, { worker: { userId: { in: ids } } }] } });
  await db.savedJob.deleteMany({ where: { OR: [{ jobId: { in: jobIds } }, { userId: { in: ids } }] } });
  await db.job.deleteMany({ where: { id: { in: jobIds } } });
  await db.user.deleteMany({ where: { id: { in: ids } } });
}
