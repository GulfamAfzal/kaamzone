// app/workers/page.js - Public verified worker directory (MF-13)
import Link from 'next/link';
import { db } from '@/lib/db.js';
import { withTimeout } from '@/lib/async.js';
import LocationSelect from '@/components/LocationSelect.js';
import Pagination from '@/components/Pagination.js';
import { SKILLS } from '@/lib/data/skills.js';

export const metadata = { title: 'Find workers' };
const PAGE_SIZE = 12;

export default async function WorkersPage({ searchParams }) {
  const { q = '', skill = '', province = '', district = '', tehsil = '', page = '1' } = await searchParams;
  const current = Math.max(1, Number.parseInt(page, 10) || 1);
  const name = q.trim().slice(0, 80);

  const where = {
    isVerified: true,
    user: { isActive: true },
    ...(SKILLS.includes(skill) && { skills: { array_contains: [skill] } }),
    ...(province && { province }),
    ...(district && { district }),
    ...(tehsil && { tehsil }),
    ...(name && { fullName: { contains: name } }),
  };

  let workers = [];
  let total = 0;
  let loadError = false;
  try {
    // FE-18: only public fields are loaded (no e-mail, phone or payment details)
    [workers, total] = await withTimeout(Promise.all([
      db.workerProfile.findMany({
        where,
        select: { id: true, fullName: true, skills: true, tehsil: true, district: true, bio: true },
        orderBy: { fullName: 'asc' },
        skip: (current - 1) * PAGE_SIZE,
        take: PAGE_SIZE,
      }),
      db.workerProfile.count({ where }),
    ]), 2500);
  } catch {
    loadError = true;
  }
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const filtered = name || skill || province || district || tehsil;

  return (
    <div className="min-h-screen bg-slate-50">
      <div className="bg-emerald-900 px-4 py-12 text-white">
        <div className="mx-auto max-w-7xl">
          <h1 className="mb-2 text-4xl font-bold">Find verified workers</h1>
          <p className="text-emerald-200">Workers whose CNIC has been checked by our administrators</p>
        </div>
      </div>

      <div className="border-b border-slate-200 bg-white">
        <form className="mx-auto grid max-w-7xl grid-cols-1 gap-4 px-4 py-5 md:grid-cols-3 lg:grid-cols-6" method="get">
          <div className="lg:col-span-2">
            <label className="field-label" htmlFor="q">Name</label>
            <input className="field" defaultValue={name} id="q" maxLength={80} name="q" placeholder="Search by name" />
          </div>
          <div>
            <label className="field-label" htmlFor="skill">Skill</label>
            <select className="field" defaultValue={skill} id="skill" name="skill">
              <option value="">All skills</option>
              {SKILLS.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>
          <LocationSelect anyLabel="Any" defaults={{ province, district, tehsil }} />
          <div className="flex items-end gap-2 md:col-span-3 lg:col-span-6">
            <button className="btn-primary" type="submit">Search workers</button>
            {filtered && <Link className="btn-secondary" href="/workers">Clear filters</Link>}
          </div>
        </form>
      </div>

      <div className="mx-auto max-w-7xl px-4 py-8">
        {loadError ? (
          <div className="panel mx-auto max-w-xl p-10 text-center"><h2 className="text-2xl font-bold text-slate-900">Workers are temporarily unavailable</h2><p className="mt-3 text-slate-500">The database service could not be reached. Please try again shortly.</p></div>
        ) : workers.length === 0 ? (
          <div className="py-16 text-center">
            <h2 className="mb-2 text-2xl font-bold text-slate-800">No workers found</h2>
            <p className="mb-6 text-slate-500">There are currently no verified workers matching your search.</p>
            <Link className="btn-primary inline-flex" href="/workers">View all workers</Link>
          </div>
        ) : (
          <>
            <p className="mb-4 text-sm text-slate-600">{total} verified worker{total === 1 ? '' : 's'}</p>
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
              {workers.map((worker) => {
                const skills = Array.isArray(worker.skills) ? worker.skills : [];
                return (
                  <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm transition hover:shadow-md" key={worker.id}>
                    <div className="mb-4 flex items-center gap-3">
                      <div className="flex h-12 w-12 items-center justify-center rounded-full bg-emerald-100 text-lg font-bold text-emerald-700">{worker.fullName.charAt(0)}</div>
                      <div>
                        <h2 className="font-bold text-slate-800">{worker.fullName}</h2>
                        <p className="text-xs font-semibold text-emerald-700">Identity verified</p>
                      </div>
                    </div>
                    <div className="mb-4 flex flex-wrap gap-2">
                      {skills.slice(0, 3).map((s) => <span className="rounded bg-slate-100 px-2 py-1 text-xs font-medium text-slate-600" key={s}>{s}</span>)}
                      {skills.length > 3 && <span className="text-xs font-medium text-slate-500">+{skills.length - 3} more</span>}
                    </div>
                    <p className="mb-3 text-sm text-slate-500">{worker.tehsil}, {worker.district}</p>
                    {worker.bio && <p className="mb-4 line-clamp-2 text-sm text-slate-600">{worker.bio}</p>}
                    <Link className="text-sm font-semibold text-emerald-700 hover:underline" href={`/workers/${worker.id}`}>View profile &rarr;</Link>
                  </div>
                );
              })}
            </div>
            <Pagination basePath="/workers" page={current} pages={pages} params={{ q: name, skill, province, district, tehsil }} />
          </>
        )}
      </div>
    </div>
  );
}
