import { redirect } from 'next/navigation';
import { requireUser } from '@/lib/session.js';
import { db } from '@/lib/db.js';
import JobForm from '@/components/forms/JobForm.js';

export const metadata = { title: 'Post a job' };

export default async function PostJobPage() {
  const session = await requireUser(['JOB_PROVIDER']);
  const profile = await db.clientProfile.findUnique({ where: { userId: session.user.id }, select: { province: true, district: true, tehsil: true } });
  if (!profile) redirect('/dashboard/client/setup');
  // Start with the employer's own location; it can be changed in the form.
  return <JobForm initial={profile} />;
}
