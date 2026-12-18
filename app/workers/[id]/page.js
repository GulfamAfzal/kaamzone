import Link from 'next/link';
import { notFound } from 'next/navigation';
import { auth } from '@/auth.js';
import { db } from '@/lib/db.js';
import { formatDate } from '@/lib/format.js';

// MF-04: public profile of a verified worker. Contact details stay private (MF-11:
// they are shared only after the worker is accepted for a job).
export async function generateMetadata({ params }) {
  const { id } = await params;
  const worker = await db.workerProfile.findUnique({ where: { id }, select: { fullName: true, isVerified: true } }).catch(() => null);
  return { title: worker?.isVerified ? worker.fullName : 'Worker' };
}

export default async function WorkerProfilePage({ params }) {
  const { id } = await params;
  const [session, worker] = await Promise.all([
    auth(),
    db.workerProfile.findUnique({
      where: { id },
      select: {
        fullName: true, skills: true, province: true, district: true, tehsil: true, bio: true, isVerified: true,
        userId: true,
        user: { select: { isActive: true, createdAt: true } },
        _count: { select: { applications: { where: { status: 'ACCEPTED' } } } },
      },
    }).catch(() => null),
  ]);
  if (!worker || !worker.isVerified || !worker.user.isActive) notFound();
  const skills = Array.isArray(worker.skills) ? worker.skills : [];
  // MF-17: ratings from employers after completed jobs
  const reviews = await db.review.findMany({ where: { targetId: worker.userId }, orderBy: { createdAt: 'desc' }, take: 10, include: { reviewer: { select: { clientProfile: { select: { fullName: true } } } } } });
  const rating = await db.review.aggregate({ where: { targetId: worker.userId }, _avg: { rating: true }, _count: true });
  const isEmployer = session?.user?.role === 'JOB_PROVIDER';

  return (
    <main className="min-h-screen bg-slate-50">
      <header className="bg-emerald-950 px-4 py-12 text-white">
        <div className="mx-auto max-w-4xl">
          <Link className="text-sm font-semibold text-emerald-200 hover:text-white" href="/workers">&larr; All workers</Link>
          <div className="mt-6 flex items-center gap-4">
            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-emerald-100 text-2xl font-bold text-emerald-800">{worker.fullName.charAt(0)}</div>
            <div>
              <h1 className="text-3xl font-bold md:text-4xl">{worker.fullName}</h1>
              <p className="mt-1 text-emerald-100">{worker.tehsil}, {worker.district}, {worker.province}</p>
            </div>
          </div>
        </div>
      </header>
      <div className="mx-auto grid max-w-4xl gap-6 px-4 py-10 md:grid-cols-[1fr_260px]">
        <article className="panel space-y-6 p-6">
          <section>
            <h2 className="text-lg font-bold text-slate-900">Skills</h2>
            <p className="mt-3 flex flex-wrap gap-2">{skills.map((s) => <span className="status" key={s}>{s}</span>)}</p>
          </section>
          <section>
            <h2 className="text-lg font-bold text-slate-900">About</h2>
            <p className="mt-2 whitespace-pre-line leading-7 text-slate-600">{worker.bio || 'No description yet.'}</p>
          </section>
          <section>
            <h2 className="text-lg font-bold text-slate-900">Reviews</h2>
            {reviews.length === 0 ? <p className="mt-2 text-slate-500">No reviews yet.</p> : (
              <ul className="mt-3 space-y-3">
                {reviews.map((r) => (
                  <li className="rounded-xl bg-slate-50 p-4 text-sm" key={r.id}>
                    <p className="font-semibold text-slate-900">{'★'.repeat(r.rating)}{'☆'.repeat(5 - r.rating)} <span className="font-normal text-slate-500">by {r.reviewer.clientProfile?.fullName || 'an employer'}, {formatDate(r.createdAt)}</span></p>
                    {r.comment && <p className="mt-1 text-slate-600">{r.comment}</p>}
                  </li>
                ))}
              </ul>
            )}
          </section>
        </article>
        <aside className="space-y-4">
          <div className="panel space-y-2 p-6 text-sm">
            <p className="font-semibold text-emerald-700">Identity verified</p>
            <p className="text-slate-600">Member since {formatDate(worker.user.createdAt)}</p>
            <p className="text-slate-600">Jobs hired for: {worker._count.applications}</p>
            <p className="text-slate-600">Rating: {rating._count ? `${rating._avg.rating.toFixed(1)} / 5 (${rating._count} review${rating._count === 1 ? '' : 's'})` : 'No ratings yet'}</p>
          </div>
          <div className="rounded-2xl border border-amber-200 bg-amber-50 p-6 text-sm text-amber-900">
            <h2 className="font-bold">Want to hire {worker.fullName.split(' ')[0]}?</h2>
            <p className="mt-2">Post a job in {worker.district}. Workers with matching skills see it on their dashboard and can apply. Phone numbers are shared once you accept an applicant.</p>
            {isEmployer && <Link className="btn-primary mt-4 w-full" href="/dashboard/client/post-job">Post a job</Link>}
            {!session && <Link className="btn-primary mt-4 w-full" href="/register">Join as an employer</Link>}
          </div>
        </aside>
      </div>
    </main>
  );
}
