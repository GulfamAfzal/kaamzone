import Link from 'next/link';
import { notFound } from 'next/navigation';
import { requireUser } from '@/lib/session.js';
import { db } from '@/lib/db.js';
import { updateJobStatus } from '@/lib/actions/job-actions.js';
import ActionButton from '@/components/ActionButton.js';
import ApplicantStatusForm from '@/components/ApplicantStatusForm.js';
import ReviewForm from '@/components/ReviewForm.js';
import { formatDate, pkr, shiftDetails, statusLabel } from '@/lib/format.js';

export const metadata = { title: 'Job applicants' };

const badge = {
  ACCEPTED: 'bg-emerald-100 text-emerald-800', REJECTED: 'bg-red-100 text-red-700', WITHDRAWN: 'bg-slate-200 text-slate-600',
  SHORTLISTED: 'bg-blue-100 text-blue-800', INTERVIEW: 'bg-violet-100 text-violet-800',
};

// MF-01, FE-15: the job owner sees every applicant and manages them here.
export default async function ManageJobPage({ params, searchParams }) {
  const { id } = await params;
  const { updated } = await searchParams;
  const session = await requireUser(['JOB_PROVIDER']);
  const job = await db.job.findUnique({
    where: { id },
    include: {
      applications: {
        orderBy: { appliedAt: 'desc' },
        include: { worker: { select: { id: true, userId: true, fullName: true, phoneNumber: true, district: true, tehsil: true, skills: true, isVerified: true } } },
      },
    },
  }).catch(() => null);
  if (!job || job.clientId !== session.user.id) notFound();
  const myReviews = job.status === 'COMPLETED' ? await db.review.findMany({ where: { jobId: job.id, reviewerId: session.user.id } }) : [];
  const closed = ['COMPLETED', 'CANCELLED'].includes(job.status);

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-10">
      <div className="mx-auto max-w-5xl space-y-6">
        <Link className="text-sm font-semibold text-emerald-700 hover:underline" href="/dashboard/client/jobs">&larr; All my jobs</Link>
        {updated && <p className="form-success" role="status">Job updated.</p>}

        <section className="panel p-6">
          <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
            <div>
              <div className="flex flex-wrap gap-2"><span className="status">{statusLabel(job.status)}</span><span className="status">{job.category}</span><span className="status">{job.urgency}</span></div>
              <h1 className="mt-3 text-3xl font-bold text-slate-900">{job.title}</h1>
              <p className="mt-2 text-sm text-slate-500">{job.tehsil}, {job.district}, {job.province} · {pkr(job.budget)} · posted {formatDate(job.createdAt)}</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Link className="btn-secondary" href={`/jobs/${job.id}`}>Public view</Link>
              {job.status === 'OPEN' && <Link className="btn-secondary" href={`/dashboard/client/jobs/${job.id}/edit`}>Edit</Link>}
              {job.status === 'OPEN' && <ActionButton action={updateJobStatus} confirmText="Close this job? Workers will no longer be able to apply." fields={{ jobId: job.id, status: 'CANCELLED' }} label="Close job" />}
              {job.status === 'CANCELLED' && <ActionButton action={updateJobStatus} fields={{ jobId: job.id, status: 'OPEN' }} label="Reopen job" />}
              {job.status === 'IN_PROGRESS' && <ActionButton action={updateJobStatus} className="btn-primary" confirmText="Mark this job as completed?" fields={{ jobId: job.id, status: 'COMPLETED' }} label="Mark completed" />}
            </div>
          </div>
          {shiftDetails(job).length > 0 && (
            <dl className="mt-5 grid grid-cols-2 gap-3 border-t border-slate-100 pt-5 sm:grid-cols-5">
              {shiftDetails(job).map(([k, v]) => <div key={k}><dt className="text-xs font-bold uppercase tracking-wider text-slate-500">{k}</dt><dd className="mt-1 font-semibold text-slate-900">{v}</dd></div>)}
            </dl>
          )}
        </section>

        <section className="space-y-4">
          <h2 className="text-2xl font-bold text-slate-900">Applicants ({job.applications.length})</h2>
          {job.applications.length === 0 ? (
            <div className="panel p-10 text-center text-slate-500">No applications yet. Workers in {job.district} can see this job on the jobs page.</div>
          ) : job.applications.map((a) => (
            <article className="panel space-y-4 p-6" key={a.id}>
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div>
                  <h3 className="text-lg font-bold text-slate-900">
                    {a.worker.isVerified ? <Link className="hover:underline" href={`/workers/${a.worker.id}`}>{a.worker.fullName}</Link> : a.worker.fullName}
                  </h3>
                  <p className="text-sm text-slate-500">
                    {a.worker.tehsil}, {a.worker.district} · {a.worker.isVerified ? 'Identity verified' : 'Verification pending'} · applied {formatDate(a.appliedAt)}
                  </p>
                  {Array.isArray(a.worker.skills) && <p className="mt-2 flex flex-wrap gap-2">{a.worker.skills.map((s) => <span className="status" key={s}>{s}</span>)}</p>}
                </div>
                <span className={`status ${badge[a.status] || ''}`}>{statusLabel(a.status)}</span>
              </div>
              {a.message && <p className="rounded-xl bg-slate-50 p-4 text-sm leading-6 text-slate-700">{a.message}</p>}
              {/* MF-11: contact details only after the worker is accepted */}
              {a.status === 'ACCEPTED' && <p className="form-success">Phone: <a className="underline" href={`tel:${a.worker.phoneNumber}`}>{a.worker.phoneNumber}</a></p>}
              <ApplicantStatusForm applicationId={a.id} disabled={closed || a.status === 'WITHDRAWN'} status={a.status === 'WITHDRAWN' ? 'PENDING' : a.status} />
              {/* MF-17 */}
              {job.status === 'COMPLETED' && a.status === 'ACCEPTED' && <ReviewForm applicationId={a.id} existing={myReviews.find((r) => r.targetId === a.worker.userId)} targetLabel={a.worker.fullName} />}
            </article>
          ))}
        </section>
      </div>
    </main>
  );
}
