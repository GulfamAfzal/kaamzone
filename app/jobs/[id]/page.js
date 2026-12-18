import Link from 'next/link';
import { notFound } from 'next/navigation';
import { auth } from '@/auth.js';
import ApplicationForm from '@/components/ApplicationForm.js';
import SaveJobButton from '@/components/SaveJobButton.js';
import { db } from '@/lib/db.js';

export default async function JobDetailPage({ params }) {
  const { id } = await params;
  const session = await auth();
  const job = await db.job.findUnique({
    where: { id },
    include: { client: { include: { clientProfile: true } }, _count: { select: { applications: true } } },
  });
  if (!job) notFound();

  let workerProfile = null;
  let hasApplied = false;
  if (session?.user?.role === 'WORKER') {
    workerProfile = await db.workerProfile.findUnique({ where: { userId: session.user.id } });
    if (workerProfile) hasApplied = Boolean(await db.application.findUnique({ where: { jobId_workerId: { jobId: id, workerId: workerProfile.id } } }));
  }
  const employer = job.client.clientProfile;
  const isSaved = session?.user?.id ? Boolean(await db.savedJob.findUnique({ where: { userId_jobId: { userId: session.user.id, jobId: id } } })) : false;

  return (
    <main className="min-h-screen bg-slate-50">
      <header className="bg-emerald-950 px-4 py-12 text-white">
        <div className="mx-auto max-w-5xl">
          <Link className="text-sm font-semibold text-emerald-200 hover:text-white" href="/jobs">Back to jobs</Link>
          <p className="mt-6 text-sm font-bold uppercase tracking-widest text-emerald-300">{job.category}</p>
          <h1 className="mt-2 text-3xl font-bold md:text-5xl">{job.title}</h1>
          <p className="mt-4 text-emerald-100">{job.tehsil}, {job.district}, {job.province}</p>
        </div>
      </header>
      <div className="mx-auto grid max-w-5xl gap-8 px-4 py-10 lg:grid-cols-[1fr_300px]">
        <div className="space-y-6">
          <article className="panel p-6 md:p-8">
            <div className="flex flex-wrap gap-3">
              <span className="status">{job.status}</span><span className="status">{job.urgency}</span>
            </div>
            <dl className="mt-6 grid gap-4 border-y border-slate-200 py-6 sm:grid-cols-3">
              <div><dt className="text-xs font-bold uppercase tracking-wider text-slate-500">Budget</dt><dd className="mt-1 text-xl font-bold text-emerald-700">PKR {Number(job.budget).toLocaleString()}</dd></div>
              <div><dt className="text-xs font-bold uppercase tracking-wider text-slate-500">Applicants</dt><dd className="mt-1 text-xl font-bold text-slate-900">{job._count.applications}</dd></div>
              <div><dt className="text-xs font-bold uppercase tracking-wider text-slate-500">Posted</dt><dd className="mt-1 font-semibold text-slate-900">{new Intl.DateTimeFormat('en-PK').format(job.createdAt)}</dd></div>
            </dl>
            <h2 className="mt-7 text-xl font-bold text-slate-950">Job description</h2>
            <p className="mt-3 whitespace-pre-line leading-7 text-slate-600">{job.description}</p>
          </article>
          {session?.user?.role === 'WORKER' ? <ApplicationForm hasApplied={hasApplied} hasProfile={Boolean(workerProfile)} jobId={job.id} jobStatus={job.status} /> : !session ? <div className="panel p-6 text-center"><p className="mb-4 text-slate-600">Sign in as a worker to apply.</p><Link className="btn-primary inline-flex" href="/login">Sign in to apply</Link></div> : null}
        </div>
        <aside className="space-y-5">
          <SaveJobButton initialSaved={isSaved} jobId={job.id} />
          <div className="panel p-6"><p className="eyebrow">Employer</p><h2 className="mt-2 text-xl font-bold text-slate-950">{employer?.fullName || 'Kaamzone client'}</h2><p className="mt-2 text-sm text-slate-500">{employer?.district || job.district}, {employer?.province || job.province}</p><p className="mt-4 text-sm font-semibold text-emerald-700">{employer?.isVerified ? 'Identity verified' : 'Verification pending'}</p></div>
          <div className="rounded-2xl border border-amber-200 bg-amber-50 p-6"><h2 className="font-bold text-amber-950">Work safely</h2><ul className="mt-3 space-y-2 text-sm leading-6 text-amber-900"><li>Confirm scope and payment before starting.</li><li>Keep communication and records on the platform.</li><li>Report suspicious requests to support.</li></ul></div>
        </aside>
      </div>
    </main>
  );
}
