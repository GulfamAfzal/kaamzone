import { notFound, redirect } from 'next/navigation';
import { requireUser } from '@/lib/session.js';
import { db } from '@/lib/db.js';
import JobForm from '@/components/forms/JobForm.js';

export const metadata = { title: 'Edit job' };

export default async function EditJobPage({ params }) {
  const { id } = await params;
  const session = await requireUser(['JOB_PROVIDER']);
  const job = await db.job.findUnique({ where: { id } }).catch(() => null);
  if (!job || job.clientId !== session.user.id) notFound();
  if (job.status !== 'OPEN') redirect(`/dashboard/client/jobs/${id}`);

  const initial = {
    title: job.title, category: job.category, urgency: job.urgency,
    province: job.province, district: job.district, tehsil: job.tehsil,
    workHours: job.workHours ?? '', startTime: job.startTime ?? '',
    startDate: job.startDate ? job.startDate.toISOString().slice(0, 10) : '',
    totalDays: job.totalDays ?? '', salaryPerDay: job.salaryPerDay ? Number(job.salaryPerDay) : '',
    description: job.description,
  };
  return <JobForm initial={initial} jobId={job.id} />;
}
