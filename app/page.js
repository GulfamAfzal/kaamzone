// app/page.js - Landing page
import Link from 'next/link';
import { db } from '@/lib/db.js';
import { withTimeout } from '@/lib/async.js';
import LocationSelect from '@/components/LocationSelect.js';
import { JOB_CATEGORIES } from '@/lib/data/skills.js';

const CATEGORY_ICONS = { Electrical: 'EL', Plumbing: 'PL', Construction: 'CO', Cleaning: 'CL', Driving: 'DR', Cooking: 'CK', Gardening: 'GA', Moving: 'MV', Other: '...' };

export default async function HomePage() {
  // FE-09: real numbers from the database (hidden if the database is not reachable)
  let stats = null;
  try {
    const [workers, jobs] = await withTimeout(Promise.all([
      db.workerProfile.count({ where: { isVerified: true, user: { isActive: true } } }),
      db.job.count({ where: { status: 'OPEN' } }),
    ]), 2000);
    stats = { workers, jobs };
  } catch {
    stats = null;
  }

  return (
    <div className="flex min-h-screen flex-col bg-slate-50">
      <section className="relative overflow-hidden bg-gradient-to-br from-emerald-800 to-emerald-600 px-4 pb-32 pt-20">
        <div className="relative z-10 mx-auto max-w-7xl text-center">
          {/* FE-03: no claims the product cannot prove */}
          <h1 className="mb-6 text-5xl font-extrabold leading-tight text-white md:text-7xl">
            Find <span className="text-amber-400">CNIC-checked</span> workers <br /> near you
          </h1>
          <p className="mx-auto mb-12 max-w-3xl text-xl font-medium text-emerald-50">
            Kaamzone connects households and businesses in Pakistan with skilled workers whose identity has been checked by our team.
          </p>

          {/* FE-05: same location list as every other form */}
          <form action="/workers" className="mx-auto max-w-5xl rounded-3xl bg-white p-4 text-left shadow-2xl" method="get">
            <div className="grid grid-cols-1 gap-4 md:grid-cols-4">
              <LocationSelect anyLabel="Any" className="w-full rounded-xl border-none bg-slate-50 p-4 font-semibold text-slate-700 focus:ring-2 focus:ring-emerald-500 disabled:opacity-50" labelled={false} />
              <button className="rounded-xl bg-emerald-600 py-4 font-bold text-white shadow-lg transition-transform hover:bg-emerald-700 active:scale-95" type="submit">Search workers</button>
            </div>
            <div className="mt-4 flex flex-wrap justify-center gap-4 text-sm font-medium text-slate-500">
              <span>Popular:</span>
              <Link className="hover:text-emerald-600" href="/workers?skill=Electrician">Electrician</Link>
              <Link className="hover:text-emerald-600" href="/workers?skill=Plumber">Plumber</Link>
              <Link className="hover:text-emerald-600" href="/workers?skill=Mason">Mason (Raj-mistri)</Link>
            </div>
          </form>
          {stats && (
            <p className="mt-8 text-sm font-semibold text-emerald-50">
              {stats.workers} verified worker{stats.workers === 1 ? '' : 's'} · {stats.jobs} open job{stats.jobs === 1 ? '' : 's'}
            </p>
          )}
        </div>
      </section>

      <section className="relative z-20 -mt-16 px-4 py-24">
        <div className="mx-auto max-w-7xl">
          <div className="rounded-3xl border border-slate-100 bg-white p-10 shadow-xl">
            <div className="mb-12 flex flex-col justify-between gap-4 md:flex-row md:items-center">
              <div>
                <h2 className="text-3xl font-bold text-slate-800">Browse jobs by category</h2>
                <p className="text-slate-500">Open jobs posted by employers across Pakistan.</p>
              </div>
              {/* FE-11: link goes to the real job list */}
              <Link className="font-bold text-emerald-600 hover:underline" href="/jobs">View all jobs &rarr;</Link>
            </div>
            <div className="grid grid-cols-2 gap-6 md:grid-cols-3 lg:grid-cols-5">
              {JOB_CATEGORIES.map((name) => (
                <Link className="group flex flex-col items-center rounded-2xl border border-transparent bg-slate-50 p-6 transition hover:border-emerald-200 hover:bg-emerald-50" href={`/jobs?category=${encodeURIComponent(name)}`} key={name}>
                  <span className="mb-3 text-2xl font-black text-emerald-700 transition-transform group-hover:scale-110">{CATEGORY_ICONS[name]}</span>
                  <h3 className="font-bold text-slate-700 group-hover:text-emerald-700">{name}</h3>
                </Link>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="px-4 py-20">
        <div className="mx-auto grid max-w-7xl grid-cols-1 gap-12 md:grid-cols-3">
          <div className="rounded-2xl border-l-4 border-emerald-500 bg-white p-8 shadow-sm">
            <div className="mb-6 flex h-12 w-12 items-center justify-center rounded-full bg-emerald-100 text-xs font-black text-emerald-800">ID</div>
            <h3 className="mb-3 text-xl font-bold text-emerald-600">CNIC checked</h3>
            <p className="leading-relaxed text-slate-600">Workers and employers upload both sides of their CNIC. An administrator compares it with their details before the profile shows as verified.</p>
          </div>
          <div className="rounded-2xl border-l-4 border-amber-500 bg-white p-8 shadow-sm">
            <div className="mb-6 flex h-12 w-12 items-center justify-center rounded-full bg-amber-100 text-xs font-black text-amber-800">LOC</div>
            <h3 className="mb-3 text-xl font-bold text-amber-600">Local work</h3>
            <p className="leading-relaxed text-slate-600">Search by province, district and tehsil. Workers see jobs that match their skills in their own district.</p>
          </div>
          <div className="rounded-2xl border-l-4 border-slate-500 bg-white p-8 shadow-sm">
            <div className="mb-6 flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-xs font-black text-slate-800">TEL</div>
            <h3 className="mb-3 text-xl font-bold text-slate-700">Private contact details</h3>
            <p className="leading-relaxed text-slate-600">Phone numbers stay hidden until an employer accepts a worker for a job. Payment is agreed directly between both sides.</p>
          </div>
        </div>
      </section>

      <section className="bg-emerald-900 px-4 py-20 text-center text-white">
        <div className="mx-auto max-w-4xl">
          <p className="mb-6 font-urdu text-4xl font-bold leading-loose" lang="ur">معیاری کام، بھروسے کے ساتھ</p>
          <h2 className="mb-8 text-3xl font-bold">Ready to find work or hire help?</h2>
          <div className="flex flex-col justify-center gap-4 sm:flex-row">
            <Link className="rounded-xl bg-amber-400 px-8 py-4 text-lg font-bold text-slate-900 shadow-lg transition hover:bg-amber-500" href="/register">Register as a worker</Link>
            <Link className="rounded-xl bg-white px-8 py-4 text-lg font-bold text-emerald-800 shadow-lg transition hover:bg-emerald-50" href="/dashboard/client/post-job">Post a job for free</Link>
          </div>
        </div>
      </section>
    </div>
  );
}
