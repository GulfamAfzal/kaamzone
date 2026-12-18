import Link from 'next/link';
import { redirect } from 'next/navigation';
import { requireUser } from '@/lib/session.js';
import { db } from '@/lib/db.js';
import { pkr, statusLabel } from '@/lib/format.js';

export const metadata = { title: 'Employer dashboard' };

export default async function ClientDashboard() {
  const session = await requireUser(['JOB_PROVIDER', 'ADMIN']);
  const profile = await db.clientProfile.findUnique({ where: { userId: session.user.id } });
  if (!profile) redirect(session.user.role === 'ADMIN' ? '/admin' : '/dashboard/client/setup');

  // FE-09: real counts; FE-10: no escrow or rating cards until those features exist
  const [recentJobs, openCount, inProgressCount, newApplications] = await Promise.all([
    db.job.findMany({ where: { clientId: session.user.id }, orderBy: { createdAt: 'desc' }, take: 6, include: { _count: { select: { applications: true } } } }),
    db.job.count({ where: { clientId: session.user.id, status: 'OPEN' } }),
    db.job.count({ where: { clientId: session.user.id, status: 'IN_PROGRESS' } }),
    db.application.count({ where: { status: 'PENDING', job: { clientId: session.user.id } } }),
  ]);

  const verification = profile.isVerified
    ? ['Verified', 'bg-emerald-50 text-emerald-800']
    : profile.rejectionReason ? [`Rejected: ${profile.rejectionReason}`, 'bg-red-50 text-red-700'] : ['Pending review', 'bg-amber-50 text-amber-800'];

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-10">
      <div className="mx-auto max-w-6xl space-y-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="eyebrow">Employer dashboard</p>
            <h1 className="mt-2 text-3xl font-bold text-slate-900">Welcome, {profile.fullName}</h1>
            <p className="mt-1 text-sm text-slate-500">{profile.district}, {profile.province} · CNIC ending in {profile.cnicNumber.slice(-4)}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link className="btn-secondary" href="/dashboard/client/setup">Edit profile</Link>
            <Link className="btn-primary inline-flex" href="/dashboard/client/post-job">Post a job</Link>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[['Open jobs', openCount], ['Jobs in progress', inProgressCount], ['New applications', newApplications]].map(([label, value]) => (
            <div className="panel p-6" key={label}><p className="text-xs font-bold uppercase tracking-wider text-slate-500">{label}</p><p className="mt-2 text-3xl font-black text-emerald-700">{value}</p></div>
          ))}
          <div className={`rounded-2xl p-6 ${verification[1]}`}><p className="text-xs font-bold uppercase tracking-wider">Identity</p><p className="mt-2 font-bold">{verification[0]}</p></div>
        </div>

        <section>
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-2xl font-bold text-slate-900">Recent jobs</h2>
            <Link className="text-sm font-bold text-emerald-700 hover:underline" href="/dashboard/client/jobs">Manage all</Link>
          </div>
          <div className="space-y-3">
            {recentJobs.length ? recentJobs.map((job) => (
              <Link className="panel flex flex-col gap-2 p-5 hover:border-emerald-400 sm:flex-row sm:items-center sm:justify-between" href={`/dashboard/client/jobs/${job.id}`} key={job.id}>
                <div>
                  <p className="eyebrow">{job.category}</p>
                  <h3 className="mt-1 text-lg font-bold text-slate-900">{job.title}</h3>
                  <p className="text-sm text-slate-500">{job.tehsil}, {job.district} · {job._count.applications} applicants</p>
                </div>
                <div className="text-left sm:text-right"><p className="font-black text-slate-800">{pkr(job.budget)}</p><span className="status">{statusLabel(job.status)}</span></div>
              </Link>
            )) : (
              <div className="panel p-10 text-center">
                <h3 className="text-xl font-bold text-slate-800">Ready to hire?</h3>
                <p className="mt-2 text-sm text-slate-500">Post your requirement and find workers in {profile.district}.</p>
                <Link className="btn-primary mt-5 inline-flex" href="/dashboard/client/post-job">Post a job</Link>
              </div>
            )}
          </div>
        </section>
      </div>
    </main>
  );
}
