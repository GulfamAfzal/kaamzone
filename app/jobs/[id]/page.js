import Link from 'next/link';
import { notFound } from 'next/navigation';
import { auth } from '@/auth.js';
import ApplicationForm from '@/components/ApplicationForm.js';
import SaveJobButton from '@/components/SaveJobButton.js';
import { db } from '@/lib/db.js';
import { formatDate, pkr, shiftDetails, statusLabel } from '@/lib/format.js';

async function loadJob(id) {
  // BE-16: a bad ID or a database problem shows "not found" instead of a crash
  try {
    return await db.job.findUnique({
      where: { id },
      include: { client: { select: { clientProfile: { select: { fullName: true, district: true, province: true, isVerified: true } } } }, _count: { select: { applications: true } } },
    });
  } catch {
    return null;
  }
}

export async function generateMetadata({ params }) {
  const { id } = await params;
  const job = await loadJob(id);
  return { title: job ? job.title : 'Job not found' };
}

export default async function JobDetailPage({ params }) {
  const { id } = await params;
  const [session, job] = await Promise.all([auth(), loadJob(id)]);
  if (!job) notFound();

  const role = session?.user?.role;
  const isOwner = session?.user?.id === job.clientId;
  let workerProfile = null;
  let application = null;
  let isSaved = false;
  if (role === 'WORKER') {
    workerProfile = await db.workerProfile.findUnique({ where: { userId: session.user.id }, select: { id: true } });
    [application, isSaved] = await Promise.all([
      workerProfile ? db.application.findUnique({ where: { jobId_workerId: { jobId: id, workerId: workerProfile.id } }, select: { status: true } }) : null,
      db.savedJob.findUnique({ where: { userId_jobId: { userId: session.user.id, jobId: id } } }).then(Boolean),
    ]);
  }
  const employer = job.client.clientProfile;
  const employerRating = await db.review.aggregate({ where: { targetId: job.clientId }, _avg: { rating: true }, _count: true }).catch(() => null);
  const shift = shiftDetails(job);

  return (
    <main className="min-h-screen bg-slate-50">
      <header className="bg-emerald-950 px-4 py-12 text-white">
        <div className="mx-auto max-w-5xl">
          <Link className="text-sm font-semibold text-emerald-200 hover:text-white" href="/jobs">&larr; Back to jobs</Link>
          <p className="mt-6 text-sm font-bold uppercase tracking-widest text-emerald-300">{job.category}</p>
          <h1 className="mt-2 text-3xl font-bold md:text-5xl">{job.title}</h1>
          <p className="mt-4 text-emerald-100">{job.tehsil}, {job.district}, {job.province}</p>
        </div>
      </header>
      <div className="mx-auto grid max-w-5xl gap-8 px-4 py-10 lg:grid-cols-[1fr_300px]">
        <div className="space-y-6">
          <article className="panel p-6 md:p-8">
            <div className="flex flex-wrap gap-3">
              <span className="status">{statusLabel(job.status)}</span><span className="status">{job.urgency}</span>
            </div>
            <dl className="mt-6 grid gap-4 border-y border-slate-200 py-6 sm:grid-cols-3">
              <div><dt className="text-xs font-bold uppercase tracking-wider text-slate-500">Total budget</dt><dd className="mt-1 text-xl font-bold text-emerald-700">{pkr(job.budget)}</dd></div>
              <div><dt className="text-xs font-bold uppercase tracking-wider text-slate-500">Applicants</dt><dd className="mt-1 text-xl font-bold text-slate-900">{job._count.applications}</dd></div>
              <div><dt className="text-xs font-bold uppercase tracking-wider text-slate-500">Posted</dt><dd className="mt-1 font-semibold text-slate-900">{formatDate(job.createdAt)}</dd></div>
            </dl>
            {shift.length > 0 && (
              <dl className="grid grid-cols-2 gap-4 border-b border-slate-200 py-6 sm:grid-cols-5">
                {shift.map(([k, v]) => <div key={k}><dt className="text-xs font-bold uppercase tracking-wider text-slate-500">{k}</dt><dd className="mt-1 font-semibold text-slate-900">{v}</dd></div>)}
              </dl>
            )}
            <h2 className="mt-7 text-xl font-bold text-slate-950">Job description</h2>
            <p className="mt-3 whitespace-pre-line leading-7 text-slate-600">{job.description}</p>
          </article>

          {isOwner && <div className="panel flex flex-col gap-3 p-6 sm:flex-row sm:items-center sm:justify-between"><p className="text-slate-600">This is your job.</p><Link className="btn-primary" href={`/dashboard/client/jobs/${job.id}`}>Manage applicants</Link></div>}
          {role === 'WORKER' && <ApplicationForm applicationStatus={application?.status} hasProfile={Boolean(workerProfile)} jobId={job.id} jobStatus={job.status} />}
          {!session && <div className="panel p-6 text-center"><p className="mb-4 text-slate-600">Sign in as a worker to apply.</p><Link className="btn-primary" href="/login">Sign in to apply</Link></div>}
        </div>
        <aside className="space-y-5">
          {/* FE-14: only workers can save jobs */}
          {role === 'WORKER' && <SaveJobButton initialSaved={isSaved} jobId={job.id} />}
          <div className="panel p-6"><p className="eyebrow">Employer</p><h2 className="mt-2 text-xl font-bold text-slate-950">{employer?.fullName || 'Kaamzone employer'}</h2><p className="mt-2 text-sm text-slate-500">{employer?.district || job.district}, {employer?.province || job.province}</p><p className={`mt-4 text-sm font-semibold ${employer?.isVerified ? 'text-emerald-700' : 'text-amber-700'}`}>{employer?.isVerified ? 'Identity verified' : 'Verification pending'}</p><p className="mt-2 text-sm text-slate-600">Rating: {employerRating?._count ? `${employerRating._avg.rating.toFixed(1)} / 5 (${employerRating._count})` : 'No ratings yet'}</p></div>
          <div className="rounded-2xl border border-amber-200 bg-amber-50 p-6"><h2 className="font-bold text-amber-950">Work safely</h2><ul className="mt-3 space-y-2 text-sm leading-6 text-amber-900"><li>Confirm the work and payment before starting.</li><li>Phone numbers are shared only after an employer accepts you.</li><li>Report suspicious requests through the contact page.</li></ul></div>
        </aside>
      </div>
    </main>
  );
}
