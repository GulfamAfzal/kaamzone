// Seeds test data for the JMeter performance tests (SRS v1.2, Section 6).
// Usage:
//   npm run seed:perf              -> 5 employers, 50 workers, 50 open jobs
//   npm run seed:perf -- --jobs=1000   -> same, but 1000 open jobs (search scale test)
//   npm run seed:perf -- --clean       -> only remove the old performance data
// All accounts use the password PerfTest123 and e-mails ending in @perf.kaamzone.local.
// It also writes CSV files for JMeter into perf-data/ (users.csv, jobs.csv, workers.csv).
import { readFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { randomUUID } from 'node:crypto';
import bcrypt from 'bcryptjs';

if (!process.env.DATABASE_URL) {
  for (const file of ['../../../../.env.local', '../../../../.env']) {
    try {
      const text = readFileSync(new URL(file, import.meta.url), 'utf8');
      const match = text.match(/^DATABASE_URL=["']?([^"'\r\n]+)["']?/m);
      if (match) { process.env.DATABASE_URL = match[1]; break; }
    } catch { /* file not present */ }
  }
}
if (!process.env.DATABASE_URL) {
  console.error('DATABASE_URL is not set (checked .env.local and .env).');
  process.exit(1);
}
const { db } = await import('../../../../lib/db.js');

const args = process.argv.slice(2);
const cleanOnly = args.includes('--clean');
const jobsArg = args.find((a) => a.startsWith('--jobs='));
const JOB_COUNT = jobsArg ? Number(jobsArg.split('=')[1]) : 50;
if (!Number.isInteger(JOB_COUNT) || JOB_COUNT < 1 || JOB_COUNT > 5000) {
  console.error('--jobs must be a whole number from 1 to 5000.');
  process.exit(1);
}

const DOMAIN = '@perf.kaamzone.local';
const PASSWORD = 'PerfTest123';
const EMPLOYERS = 5;
const WORKERS = 50;
const pad = (n, len) => String(n).padStart(len, '0');

const LOCATIONS = [
  ['Punjab', 'Lahore', 'Lahore City'],
  ['Punjab', 'Rawalpindi', 'Rawalpindi'],
  ['Punjab', 'Mianwali', 'Mianwali'],
  ['Sindh', 'Badin', 'Badin'],
  ['Sindh', 'Dadu', 'Dadu'],
];
const SKILL_SETS = [
  ['Electrician'], ['Plumber'], ['Mason', 'Carpenter'], ['Painter'], ['Driver'],
  ['Cook'], ['Gardener'], ['Domestic Helper'], ['Welder', 'General Labor'], ['AC Technician', 'Electrician'],
];
const JOB_TEMPLATES = [
  ['Electrical', 'Electrician needed for house wiring', 'Need an experienced electrician to rewire two rooms and fix the main board.'],
  ['Plumbing', 'Plumber needed for kitchen pipes', 'Leaking kitchen pipes need repair. Plumber should bring basic tools.'],
  ['Construction', 'Mason needed for boundary wall', 'Build a 40 foot boundary wall with bricks. Material is on site.'],
  ['Cleaning', 'House cleaning helper for one day', 'Full cleaning of a five marla house before an event.'],
  ['Driving', 'Driver needed for goods delivery', 'Drive a loader pickup within the city for daily deliveries.'],
  ['Cooking', 'Cook needed for a family function', 'Cook rice and curry for about sixty guests.'],
  ['Gardening', 'Gardener for lawn maintenance', 'Cut grass, trim plants and clean the lawn every morning.'],
  ['Moving', 'Helpers needed to shift house', 'Load and unload furniture from a two storey house.'],
  ['Other', 'Security guard for night shift', 'Night guard needed for a small shop, 8 hours per night.'],
];

async function clean() {
  const users = await db.user.findMany({ where: { email: { endsWith: DOMAIN } }, select: { id: true } });
  const userIds = users.map((u) => u.id);
  if (!userIds.length) return 0;
  const jobs = await db.job.findMany({ where: { clientId: { in: userIds } }, select: { id: true } });
  const jobIds = jobs.map((j) => j.id);
  const workerProfiles = await db.workerProfile.findMany({ where: { userId: { in: userIds } }, select: { id: true } });
  const workerIds = workerProfiles.map((w) => w.id);
  await db.review.deleteMany({ where: { OR: [{ jobId: { in: jobIds } }, { reviewerId: { in: userIds } }, { targetId: { in: userIds } }] } });
  await db.payment.deleteMany({ where: { jobId: { in: jobIds } } });
  await db.application.deleteMany({ where: { OR: [{ jobId: { in: jobIds } }, { workerId: { in: workerIds } }] } });
  await db.savedJob.deleteMany({ where: { OR: [{ jobId: { in: jobIds } }, { userId: { in: userIds } }] } });
  await db.job.deleteMany({ where: { id: { in: jobIds } } });
  await db.user.deleteMany({ where: { id: { in: userIds } } }); // profiles are removed by cascade
  return userIds.length;
}

try {
  const removed = await clean();
  console.log(`Removed ${removed} old performance accounts and their data.`);
  if (cleanOnly) process.exit(0);

  const passwordHash = await bcrypt.hash(PASSWORD, 12);

  const employers = Array.from({ length: EMPLOYERS }, (_, i) => ({
    id: randomUUID(), email: `perf-employer-${pad(i + 1, 2)}${DOMAIN}`, n: i + 1,
  }));
  const workers = Array.from({ length: WORKERS }, (_, i) => ({
    id: randomUUID(), email: `perf-worker-${pad(i + 1, 2)}${DOMAIN}`, n: i + 1,
  }));

  await db.user.createMany({ data: [
    ...employers.map((e) => ({ id: e.id, email: e.email, passwordHash, role: 'JOB_PROVIDER' })),
    ...workers.map((w) => ({ id: w.id, email: w.email, passwordHash, role: 'WORKER' })),
  ] });

  await db.clientProfile.createMany({ data: employers.map((e) => {
    const [province, district, tehsil] = LOCATIONS[e.n % LOCATIONS.length];
    return {
      userId: e.id, fullName: `Perf Employer ${pad(e.n, 2)}`, phoneNumber: `0398${pad(e.n, 7)}`,
      cnicNumber: `99998${pad(e.n, 8)}`, paymentType: 'Bank', accountNumber: `PK00PERF${pad(e.n, 16)}`,
      province, district, tehsil, isVerified: true,
    };
  }) });

  await db.workerProfile.createMany({ data: workers.map((w) => {
    const [province, district, tehsil] = LOCATIONS[w.n % LOCATIONS.length];
    return {
      userId: w.id, fullName: `Perf Worker ${pad(w.n, 2)}`, phoneNumber: `0399${pad(w.n, 7)}`,
      bio: 'Performance test worker with several years of local work experience.',
      cnicNumber: `99999${pad(w.n, 8)}`, province, district, tehsil, paymentType: 'Bank',
      accountNumber: `PK00PERF${pad(w.n + 100, 16)}`, skills: SKILL_SETS[w.n % SKILL_SETS.length], isVerified: true,
    };
  }) });

  const jobs = Array.from({ length: JOB_COUNT }, (_, i) => {
    const [category, title, description] = JOB_TEMPLATES[i % JOB_TEMPLATES.length];
    const [province, district, tehsil] = LOCATIONS[i % LOCATIONS.length];
    const days = (i % 5) + 1;
    const perDay = 1500 + (i % 6) * 250;
    return {
      id: randomUUID(), clientId: employers[i % EMPLOYERS].id, title: `${title} #${i + 1}`, category,
      province, district, tehsil, description, workHours: 8, startDate: new Date('2030-01-15T00:00:00Z'),
      startTime: '09:00', totalDays: days, salaryPerDay: perDay, budget: days * perDay,
      urgency: i % 4 === 0 ? 'Urgent' : 'Standard', status: 'OPEN',
      createdAt: new Date(Date.now() - i * 60_000),
    };
  });
  for (let i = 0; i < jobs.length; i += 500) await db.job.createMany({ data: jobs.slice(i, i + 500) });

  const profiles = await db.workerProfile.findMany({ where: { userId: { in: workers.map((w) => w.id) } }, select: { id: true } });

  mkdirSync(new URL('../perf-data/', import.meta.url), { recursive: true });
  const out = (name, rows) => writeFileSync(new URL(`../perf-data/${name}`, import.meta.url), rows.join('\n') + '\n');
  out('users.csv', ['email,password,role',
    ...employers.map((e) => `${e.email},${PASSWORD},JOB_PROVIDER`),
    ...workers.map((w) => `${w.email},${PASSWORD},WORKER`)]);
  out('jobs.csv', ['jobId', ...jobs.map((j) => j.id)]);
  out('workers.csv', ['workerProfileId', ...profiles.map((p) => p.id)]);

  console.log(`Created ${EMPLOYERS} employers, ${WORKERS} workers and ${JOB_COUNT} open jobs.`);
  console.log(`Password for all accounts: ${PASSWORD}`);
  console.log('JMeter CSV files written to perf-data/ (users.csv, jobs.csv, workers.csv).');
} catch (error) {
  console.error('Seeding failed:', error.message);
  process.exitCode = 1;
} finally {
  await db.$disconnect();
}
