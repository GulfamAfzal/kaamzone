import Link from 'next/link';
import { requireUser } from '@/lib/session.js';
import { db } from '@/lib/db.js';
import { pkr, statusLabel } from '@/lib/format.js';

export const metadata = { title: 'Manage jobs' };

export default async function ClientJobsPage({ searchParams }) {
  const { posted } = await searchParams;
  const session = await requireUser(['JOB_PROVIDER']);
  const jobs = await db.job.findMany({ where: { clientId: session.user.id }, include: { _count: { select: { applications: true } } }, orderBy: { createdAt: 'desc' } });
  return (
    <main className="min-h-screen bg-slate-50 px-4 py-10">
      <div className="mx-auto max-w-6xl">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="eyebrow">Employer workspace</p>
            <h1 className="mt-2 text-4xl font-bold">Manage jobs</h1>
            <p className="mt-2 text-slate-600">Open a job to review applicants, edit it, or change its status.</p>
          </div>
          <Link className="btn-primary inline-flex" href="/dashboard/client/post-job">Post a job</Link>
        </div>
        {posted && <p className="form-success mt-6" role="status">Your job is published. Workers can now see it on the jobs page.</p>}
        <div className="mt-8 space-y-4">
          {jobs.length ? jobs.map((job) => (
            <article className="panel p-6" key={job.id}>
              <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
                <div>
                  <div className="flex flex-wrap gap-2"><span className="status">{statusLabel(job.status)}</span><span className="status">{job._count.applications} applications</span></div>
                  <h2 className="mt-3 text-xl font-bold">{job.title}</h2>
                  <p className="mt-2 text-sm text-slate-500">{job.tehsil}, {job.district} · {pkr(job.budget)}</p>
                </div>
                <Link className="btn-primary inline-flex" href={`/dashboard/client/jobs/${job.id}`}>Applicants and actions</Link>
              </div>
            </article>
          )) : (
            <div className="panel p-10 text-center"><h2 className="text-xl font-bold">No jobs posted</h2><p className="mt-2 text-slate-500">Create your first listing to start receiving applications.</p></div>
          )}
        </div>
      </div>
    </main>
  );
}
