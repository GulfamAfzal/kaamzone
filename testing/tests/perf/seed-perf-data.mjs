// NFR-01 data set: 50 OPEN jobs and 50 verified workers (plus 1 employer), in the database of DATABASE_URL.
// Usage: DATABASE_URL=... node --no-warnings testing/tests/perf/seed-perf-data.mjs
import bcrypt from 'bcryptjs';
const { db } = await import('../../../lib/db.js');
const hash = await bcrypt.hash('PerfTest123', 12);
const pad = (n, w) => String(n).padStart(w, '0');
try {
  const emp = await db.user.upsert({ where: { email: 'perf-employer@test.kaamzone.local' }, update: {}, create: { email: 'perf-employer@test.kaamzone.local', passwordHash: hash, role: 'JOB_PROVIDER' } });
  await db.clientProfile.upsert({ where: { userId: emp.id }, update: {}, create: { userId: emp.id, fullName: 'Perf Employer', phoneNumber: '03009990000', cnicNumber: '3520100000000', paymentType: 'Bank', accountNumber: 'PK00PERF0000000000000000', province: 'Punjab', district: 'Lahore', tehsil: 'Lahore City', isVerified: true } });
  await db.job.deleteMany({ where: { clientId: emp.id } });
  for (let i = 1; i <= 50; i++) {
    await db.job.create({ data: { clientId: emp.id, title: `Performance test job ${pad(i, 2)}`, category: ['Electrical', 'Plumbing', 'Cleaning', 'Driving', 'Construction'][i % 5], province: 'Punjab', district: 'Lahore', tehsil: 'Lahore City', workHours: 8, startDate: new Date('2030-01-15T00:00:00Z'), startTime: '09:00', totalDays: 5, salaryPerDay: 1500, budget: 7500, urgency: i % 4 ? 'Standard' : 'Urgent', description: `Seeded job ${i} for the NFR-01 and NFR-03 performance checks.` } });
  }
  for (let i = 1; i <= 50; i++) {
    const email = `perf-worker-${pad(i, 2)}@test.kaamzone.local`;
    const u = await db.user.upsert({ where: { email }, update: {}, create: { email, passwordHash: hash, role: 'WORKER' } });
    await db.workerProfile.upsert({ where: { userId: u.id }, update: { isVerified: true }, create: { userId: u.id, fullName: `Perf Worker ${pad(i, 2)}`, phoneNumber: `0301${pad(i, 7)}`, cnicNumber: `35202${pad(i, 8)}`, province: 'Punjab', district: 'Lahore', tehsil: 'Lahore City', paymentType: 'Bank', accountNumber: `PK00PERF${pad(i, 16)}`, skills: ['Electrician'], bio: 'Seeded verified worker for the NFR-01 performance check.', isVerified: true } });
  }
  console.log('jobs OPEN:', await db.job.count({ where: { status: 'OPEN' } }), '| verified workers:', await db.workerProfile.count({ where: { isVerified: true } }));
} finally { await db.$disconnect(); }
