import Link from 'next/link';
import { requireUser } from '@/lib/session.js';
import { pkr } from '@/lib/format.js';
import { db } from '@/lib/db.js';
export const metadata = { title: 'Saved jobs' };
export default async function SavedJobsPage() {
  const session = await requireUser(['WORKER']);
  const items = await db.savedJob.findMany({ where: { userId: session.user.id }, include: { job: true }, orderBy: { createdAt: 'desc' } });
  return <main className="min-h-screen bg-slate-50 px-4 py-12"><div className="mx-auto max-w-5xl"><p className="eyebrow">Your shortlist</p><h1 className="mt-2 text-4xl font-bold text-slate-950">Saved jobs</h1><p className="mt-3 text-slate-600">Keep promising opportunities together and return when you are ready to apply.</p><div className="mt-8 grid gap-4">{items.length ? items.map(({ job }) => <article className="panel flex flex-col gap-4 p-6 sm:flex-row sm:items-center sm:justify-between" key={job.id}><div><p className="eyebrow">{job.category}</p><h2 className="mt-1 text-xl font-bold">{job.title}</h2><p className="mt-2 text-sm text-slate-500">{job.tehsil}, {job.district} · {pkr(job.budget)} · {job.status.replace('_', ' ').toLowerCase()}</p></div><Link className="btn-primary inline-flex" href={`/jobs/${job.id}`}>View job</Link></article>) : <div className="panel p-10 text-center"><h2 className="text-xl font-bold">No saved jobs yet</h2><p className="mt-2 text-slate-500">Browse open jobs and save the ones that fit.</p><Link className="btn-primary mt-5 inline-flex" href="/jobs">Browse jobs</Link></div>}</div></div></main>;
}
