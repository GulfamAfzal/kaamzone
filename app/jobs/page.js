// app/jobs/page.js - Public job browsing with filters (MF-12)
import Link from 'next/link';
import { db } from '@/lib/db.js';
import { withTimeout } from '@/lib/async.js';
import LocationSelect from '@/components/LocationSelect.js';
import Pagination from '@/components/Pagination.js';
import { JOB_CATEGORIES } from '@/lib/data/skills.js';
import { formatDate, pkr } from '@/lib/format.js';

export const metadata = { title: 'Browse jobs' };
const PAGE_SIZE = 12;

export default async function JobsPage({ searchParams }) {
  const { q = '', category = '', province = '', district = '', tehsil = '', page = '1' } = await searchParams;
  const current = Math.max(1, Number.parseInt(page, 10) || 1);
  const keyword = q.trim().slice(0, 80);

  const where = {
    status: 'OPEN',
    ...(JOB_CATEGORIES.includes(category) && { category }),
    ...(province && { province }),
    ...(district && { district }),
    ...(tehsil && { tehsil }),
    ...(keyword && { OR: [{ title: { contains: keyword } }, { description: { contains: keyword } }] }),
  };

  let jobs = [];
  let total = 0;
  let loadError = false;
  try {
    [jobs, total] = await withTimeout(Promise.all([
      db.job.findMany({
        where,
        include: { _count: { select: { applications: true } } },
        orderBy: { createdAt: 'desc' },
        skip: (current - 1) * PAGE_SIZE,
        take: PAGE_SIZE,
      }),
      db.job.count({ where }),
    ]), 2500);
  } catch {
    loadError = true;
  }
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const filtered = keyword || category || province || district || tehsil;

  return (
    <div className="min-h-screen bg-slate-50">
      <div className="bg-emerald-900 px-4 py-12 text-white">
        <div className="mx-auto max-w-7xl">
          <h1 className="mb-2 text-4xl font-bold">Browse available jobs</h1>
          <p className="text-emerald-200">Find work opportunities in your area</p>
        </div>
      </div>

      <div className="border-b border-slate-200 bg-white">
        <form className="mx-auto grid max-w-7xl grid-cols-1 gap-4 px-4 py-5 md:grid-cols-3 lg:grid-cols-6" method="get">
          <div className="lg:col-span-2">
            <label className="field-label" htmlFor="q">Keyword</label>
            <input className="field" defaultValue={keyword} id="q" maxLength={80} name="q" placeholder="e.g. mason, wiring, driver" />
          </div>
          <div>
            <label className="field-label" htmlFor="category">Category</label>
            <select className="field" defaultValue={category} id="category" name="category">
              <option value="">All categories</option>
              {JOB_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
          <LocationSelect anyLabel="Any" defaults={{ province, district, tehsil }} />
          <div className="flex items-end gap-2 md:col-span-3 lg:col-span-6">
            <button className="btn-primary" type="submit">Search jobs</button>
            {filtered && <Link className="btn-secondary" href="/jobs">Clear filters</Link>}
          </div>
        </form>
      </div>

      <div className="mx-auto max-w-7xl px-4 py-8">
        {loadError ? (
          <div className="panel mx-auto max-w-xl p-10 text-center"><h2 className="text-2xl font-bold text-slate-900">Jobs are temporarily unavailable</h2><p className="mt-3 text-slate-500">The database service could not be reached. Please try again shortly.</p></div>
        ) : jobs.length === 0 ? (
          <div className="py-16 text-center">
            <h2 className="mb-2 text-2xl font-bold text-slate-800">No jobs found</h2>
            <p className="mb-6 text-slate-500">There are currently no open jobs matching your search.</p>
            <Link className="btn-primary inline-flex" href="/jobs">View all jobs</Link>
          </div>
        ) : (
          <>
            <p className="mb-4 text-sm text-slate-600">{total} open job{total === 1 ? '' : 's'}</p>
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
              {jobs.map((job) => (
                <div className="flex flex-col rounded-xl border border-slate-200 bg-white p-6 shadow-sm transition hover:shadow-md" key={job.id}>
                  <div className="mb-4 flex items-start justify-between">
                    <span className="rounded bg-emerald-50 px-2 py-1 text-xs font-bold uppercase tracking-wider text-emerald-700">{job.category}</span>
                    <span className="text-xs font-medium text-slate-500">{formatDate(job.createdAt)}</span>
                  </div>
                  <h2 className="mb-2 line-clamp-2 text-lg font-bold text-slate-800">{job.title}</h2>
                  <p className="mb-3 text-sm text-slate-500">{job.tehsil}, {job.district}</p>
                  <div className="mb-4 flex items-center justify-between">
                    <span className="text-lg font-bold text-emerald-700">{pkr(job.budget)}</span>
                    <span className="text-xs font-medium text-slate-500">{job._count.applications} applicants</span>
                  </div>
                  {job.urgency === 'Urgent' && <span className="mb-4 w-fit rounded bg-red-100 px-2 py-1 text-xs font-medium text-red-700">Urgent</span>}
                  <Link className="btn-primary mt-auto w-full" href={`/jobs/${job.id}`}>View details</Link>
                </div>
              ))}
            </div>
            <Pagination basePath="/jobs" page={current} pages={pages} params={{ q: keyword, category, province, district, tehsil }} />
          </>
        )}
      </div>
    </div>
  );
}
