// Creates (or resets) the three base test accounts. Safe to run again.
// Usage: node --env-file=.env testing/env/seed-accounts.mjs
// Accounts only: worker and employer profiles are created by the tests themselves.
// Passwords follow VR-02 (8-72 chars, upper, lower, digit); hashes use bcrypt cost 12 (FR-04).
import bcrypt from 'bcryptjs';
const { db } = await import('../../lib/db.js');

export const ACCOUNTS = [
  { email: 'worker@test.kaamzone.local', password: 'Worker123', role: 'WORKER' },
  { email: 'employer@test.kaamzone.local', password: 'Employer123', role: 'JOB_PROVIDER' },
  { email: 'admin@test.kaamzone.local', password: 'Admin1234', role: 'ADMIN' }, // SRS §2.6: admin set in the DB
];

try {
  for (const a of ACCOUNTS) {
    const passwordHash = await bcrypt.hash(a.password, 12);
    await db.user.upsert({
      where: { email: a.email },
      update: { passwordHash, role: a.role, isActive: true },
      create: { email: a.email, passwordHash, role: a.role },
    });
    console.log(`ok  ${a.role.padEnd(12)} ${a.email} / ${a.password}`);
  }
} finally {
  await db.$disconnect();
}
