import { randomUUID } from 'node:crypto';
import { readFileSync } from 'node:fs';
import bcrypt from 'bcryptjs';

if (!process.env.DATABASE_URL) {
  const localEnv = readFileSync(new URL('../.env.local', import.meta.url), 'utf8');
  const match = localEnv.match(/^DATABASE_URL=["']?([^"'\r\n]+)["']?/m);
  if (match) process.env.DATABASE_URL = match[1];
}
const { db } = await import('../lib/db.js');

const runId = randomUUID();
const employerId = randomUUID();
const workerId = randomUUID();
let jobId;

function check(value, message) {
  if (!value) throw new Error(message);
}

try {
  const passwordHash = await bcrypt.hash('SmokeTest1', 12);
  await db.user.createMany({ data: [
    { id: employerId, email: `employer-${runId}@test.kaamzone.local`, passwordHash, role: 'JOB_PROVIDER' },
    { id: workerId, email: `worker-${runId}@test.kaamzone.local`, passwordHash, role: 'WORKER' },
  ] });
  const employerProfile = await db.clientProfile.create({ data: {
    userId: employerId, fullName: 'Smoke Test Employer', phoneNumber: `030${runId.replaceAll('-', '').slice(0, 8)}`,
    cnicNumber: `1${runId.replaceAll('-', '').replaceAll(/[a-f]/g, '1').slice(0, 12)}`, paymentType: 'Bank',
    accountNumber: 'PK00TEST0000000000000000', province: 'Punjab', district: 'Lahore', tehsil: 'Lahore City',
  } });
  check(employerProfile.userId === employerId, 'Employer profile creation failed');
  const workerProfile = await db.workerProfile.create({ data: {
    userId: workerId, fullName: 'Smoke Test Worker', phoneNumber: `031${runId.replaceAll('-', '').slice(0, 8)}`,
    cnicNumber: `2${runId.replaceAll('-', '').replaceAll(/[a-f]/g, '2').slice(0, 12)}`, province: 'Punjab',
    district: 'Lahore', tehsil: 'Lahore City', paymentType: 'Bank', accountNumber: 'PK00TEST1111111111111111',
    skills: ['Electrician'], bio: 'Experienced test worker for automated marketplace verification.',
  } });
  const job = await db.job.create({ data: {
    clientId: employerId, title: 'Smoke test electrical job', category: 'Electrical', province: 'Punjab',
    district: 'Lahore', tehsil: 'Lahore City', budget: 2500, description: 'Automated full-stack smoke test job listing.',
    workHours: 8, startDate: new Date('2030-01-15T00:00:00Z'), startTime: '09:00', totalDays: 1, salaryPerDay: 2500,
  } });
  jobId = job.id;
  const application = await db.application.create({ data: { jobId, workerId: workerProfile.id, message: 'Qualified and available for this test job.' } });
  await db.savedJob.create({ data: { userId: workerId, jobId } });
  check(application.jobId === jobId, 'Application creation failed');
  let duplicateBlocked = false;
  try {
    await db.application.create({ data: { jobId, workerId: workerProfile.id, message: 'Duplicate application.' } });
  } catch {
    duplicateBlocked = true;
  }
  check(duplicateBlocked, 'Duplicate application constraint failed');
  const dashboardCounts = await Promise.all([
    db.job.count({ where: { clientId: employerId } }),
    db.application.count({ where: { workerId: workerProfile.id } }),
    db.savedJob.count({ where: { userId: workerId } }),
  ]);
  check(dashboardCounts.every(count => count === 1), 'Dashboard count queries failed');
  // Audit fixes: shift columns, application status list, hiring flow, skill filter, verification
  check(job.startTime === '09:00' && job.totalDays === 1 && Number(job.salaryPerDay) === 2500, 'Job shift columns failed');
  check(application.status === 'PENDING', 'Application default status failed');
  let badStatusBlocked = false;
  try {
    await db.application.update({ where: { id: application.id }, data: { status: 'HIRED' } });
  } catch {
    badStatusBlocked = true;
  }
  check(badStatusBlocked, 'Application status enum failed');
  await db.$transaction([
    db.application.update({ where: { id: application.id }, data: { status: 'ACCEPTED' } }),
    db.job.update({ where: { id: jobId }, data: { status: 'IN_PROGRESS' } }),
  ]);
  check((await db.job.findUnique({ where: { id: jobId } })).status === 'IN_PROGRESS', 'Hiring flow failed');
  const bySkill = await db.workerProfile.count({ where: { id: workerProfile.id, skills: { array_contains: ['Electrician'] } } });
  check(bySkill === 1, 'Skill filter query failed');
  await db.workerProfile.update({ where: { id: workerProfile.id }, data: { isVerified: false, rejectionReason: 'Blurry image' } });
  check((await db.workerProfile.findUnique({ where: { id: workerProfile.id } })).rejectionReason === 'Blurry image', 'Rejection reason failed');
  console.log('Smoke test passed: accounts, profiles, jobs, shift details, applications, status list, hiring, skill filter, verification, saved jobs, constraints, and counts.');
} finally {
  await db.savedJob.deleteMany({ where: { userId: workerId } });
  if (jobId) await db.application.deleteMany({ where: { jobId } });
  if (jobId) await db.job.deleteMany({ where: { id: jobId } });
  await db.workerProfile.deleteMany({ where: { userId: workerId } });
  await db.clientProfile.deleteMany({ where: { userId: employerId } });
  await db.user.deleteMany({ where: { id: { in: [employerId, workerId] } } });
  await db.$disconnect();
}
