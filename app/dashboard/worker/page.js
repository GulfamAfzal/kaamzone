import Link from 'next/link';
import { redirect } from 'next/navigation';
import { requireUser } from '@/lib/session.js';
import { db } from '@/lib/db.js';
import { withdrawApplication } from '@/lib/actions/application-actions.js';
import ActionButton from '@/components/ActionButton.js';
import ReviewForm from '@/components/ReviewForm.js';
import { categoriesForSkills } from '@/lib/data/skills.js';
import { formatDate, pkr, statusLabel } from '@/lib/format.js';

export const metadata = { title: 'Worker dashboard' };

const badge = {
  ACCEPTED: 'bg-emerald-100 text-emerald-700', REJECTED: 'bg-red-100 text-red-700', WITHDRAWN: 'bg-slate-200 text-slate-600',
};

export default async function WorkerDashboard() {
  const session = await requireUser(['WORKER', 'ADMIN']);
  const workerProfile = await db.workerProfile.findUnique({ where: { userId: session.user.id } });
  if (!workerProfile) redirect(session.user.role === 'ADMIN' ? '/admin' : '/dashboard/worker/profile');

  // BE-10: jobs in the worker's district that match their skills
  const categories = categoriesForSkills(Array.isArray(workerProfile.skills) ? workerProfile.skills : []);
  const jobWhere = { status: 'OPEN', province: workerProfile.province, district: workerProfile.district, category: { in: categories } };

  const [availableJobs, availableCount, myApplications, applicationCount, savedCount] = await Promise.all([
    db.job.findMany({ where: jobWhere, include: { _count: { select: { applications: true } } }, orderBy: { createdAt: 'desc' }, take: 20 }),
    db.job.count({ where: jobWhere }), // FE-09: real totals, not list length
    db.application.findMany({
      where: { workerId: workerProfile.id },
      include: { job: { include: { client: { include: { clientProfile: { select: { fullName: true, phoneNumber: true } } } } } } },
      orderBy: { appliedAt: 'desc' },
      take: 10,
    }),
    db.application.count({ where: { workerId: workerProfile.id } }),
    db.savedJob.count({ where: { userId: session.user.id } }),
  ]);
  const myReviews = await db.review.findMany({ where: { reviewerId: session.user.id, jobId: { in: myApplications.map((a) => a.jobId) } }, select: { jobId: true, rating: true, comment: true } });

  const status = workerProfile.isVerified
    ? ['Verified', 'text-emerald-600']
    : workerProfile.rejectionReason ? ['Rejected', 'text-red-600'] : ['Pending review', 'text-amber-600'];

  return (
    <main className="min-h-screen bg-slate-50">
      <div className="bg-emerald-900 px-4 py-6 text-white">
        <div className="mx-auto flex max-w-7xl flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold">Worker dashboard</h1>
            <p className="text-sm text-emerald-200">Welcome back, {workerProfile.fullName}</p>
          </div>
          {/* FE-08: links to profile and saved jobs */}
          <div className="flex flex-wrap gap-2">
            <Link className="rounded-lg bg-white/10 px-4 py-2 text-sm font-semibold hover:bg-white/20" href="/dashboard/worker/profile">Edit profile</Link>
            <Link className="rounded-lg bg-white/10 px-4 py-2 text-sm font-semibold hover:bg-white/20" href="/dashboard/saved">Saved jobs ({savedCount})</Link>
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-4 py-8">
        {workerProfile.rejectionReason && !workerProfile.isVerified && (
          <p className="form-error mb-6">Your verification was rejected: {workerProfile.rejectionReason}. <Link className="font-bold underline" href="/dashboard/worker/profile">Update your profile</Link>.</p>
        )}
        <div className="mb-8 grid grid-cols-1 gap-6 md:grid-cols-3">
          <div className="panel p-6"><p className="text-xs font-bold uppercase tracking-wider text-slate-500">Profile status</p><p className={`mt-1 text-lg font-bold ${status[1]}`}>{status[0]}</p></div>
          <div className="panel p-6"><p className="text-xs font-bold uppercase tracking-wider text-slate-500">Matching jobs in {workerProfile.district}</p><p className="mt-1 text-3xl font-bold text-slate-800">{availableCount}</p></div>
          <div className="panel p-6"><p className="text-xs font-bold uppercase tracking-wider text-slate-500">My applications</p><p className="mt-1 text-3xl font-bold text-slate-800">{applicationCount}</p></div>
        </div>

        <div className="grid grid-cols-1 gap-8 lg:grid-cols-2">
          <section>
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-xl font-bold text-slate-800">Jobs for your skills in {workerProfile.district}</h2>
              <Link className="text-sm font-semibold text-emerald-700 hover:underline" href={`/jobs?province=${encodeURIComponent(workerProfile.province)}&district=${encodeURIComponent(workerProfile.district)}`}>All jobs here &rarr;</Link>
            </div>
            <div className="space-y-4">
              {availableJobs.length === 0 ? (
                <div className="panel p-8 text-center text-slate-500">No matching jobs in your area right now.</div>
              ) : availableJobs.map((job) => (
                <Link className="panel block p-5 hover:shadow-md" href={`/jobs/${job.id}`} key={job.id}>
                  <div className="mb-2 flex items-start justify-between"><span className="eyebrow">{job.category}</span><span className="font-bold text-slate-800">{pkr(job.budget)}</span></div>
                  <h3 className="font-bold text-slate-800">{job.title}</h3>
                  <p className="mt-1 text-sm text-slate-500">{job.tehsil}, {job.district} · {job._count.applications} applicants</p>
                </Link>
              ))}
            </div>
          </section>

          <section>
            <h2 className="mb-4 text-xl font-bold text-slate-800">My recent applications</h2>
            <div className="space-y-4">
              {myApplications.length === 0 ? (
                <div className="panel p-8 text-center">
                  <p className="text-slate-500">You haven&apos;t applied to any jobs yet.</p>
                  <Link className="btn-primary mt-4 inline-flex" href="/jobs">Browse jobs</Link>
                </div>
              ) : myApplications.map((application) => (
                <article className="panel p-5" key={application.id}>
                  <div className="mb-2 flex items-start justify-between">
                    <span className={`status ${badge[application.status] || 'bg-amber-100 text-amber-700'}`}>{statusLabel(application.status)}</span>
                    <span className="text-xs text-slate-500">{formatDate(application.appliedAt)}</span>
                  </div>
                  <h3 className="font-bold text-slate-800">{application.job.title}</h3>
                  <p className="text-sm text-slate-500">{application.job.client.clientProfile?.fullName || 'Employer'} · {pkr(application.job.budget)}</p>
                  {/* MF-11: employer phone shown once the worker is accepted */}
                  {application.status === 'ACCEPTED' && application.job.client.clientProfile?.phoneNumber && (
                    <p className="form-success mt-3 text-sm">You are hired. Employer phone: <a className="underline" href={`tel:${application.job.client.clientProfile.phoneNumber}`}>{application.job.client.clientProfile.phoneNumber}</a></p>
                  )}
                  {application.status === 'ACCEPTED' && application.job.status === 'COMPLETED' && (
                    <div className="mt-3"><ReviewForm applicationId={application.id} existing={myReviews.find((r) => r.jobId === application.jobId)} targetLabel={application.job.client.clientProfile?.fullName || 'the employer'} /></div>
                  )}
                  <div className="mt-3 flex flex-wrap items-center gap-3">
                    <Link className="text-sm font-semibold text-emerald-700 hover:underline" href={`/jobs/${application.job.id}`}>View job &rarr;</Link>
                    {['PENDING', 'REVIEWING', 'SHORTLISTED', 'INTERVIEW'].includes(application.status) && (
                      <ActionButton action={withdrawApplication} className="text-sm font-semibold text-red-700 hover:underline" confirmText="Withdraw this application?" fields={{ applicationId: application.id }} label="Withdraw" pendingLabel="Withdrawing..." />
                    )}
                  </div>
                </article>
              ))}
            </div>
          </section>
        </div>
      </div>
    </main>
  );
}
