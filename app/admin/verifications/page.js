import Link from 'next/link';
import { requireUser } from '@/lib/session.js';
import { db } from '@/lib/db.js';
import VerificationReview from '@/components/VerificationReview.js';
import { formatDate } from '@/lib/format.js';

export const metadata = { title: 'Verifications' };

const pendingWhere = { isVerified: false, rejectionReason: null, cnicImages: { not: null } };

// MF-02, MF-03: admins compare the entered details with the CNIC images and decide.
export default async function VerificationsPage() {
  await requireUser(['ADMIN']);
  const [workers, clients] = await Promise.all([
    db.workerProfile.findMany({ where: pendingWhere, include: { user: { select: { email: true, createdAt: true } } }, orderBy: { user: { createdAt: 'asc' } }, take: 50 }),
    db.clientProfile.findMany({ where: pendingWhere, include: { user: { select: { email: true, createdAt: true } } }, orderBy: { user: { createdAt: 'asc' } }, take: 50 }),
  ]);
  const items = [...workers.map((p) => ({ kind: 'worker', p })), ...clients.map((p) => ({ kind: 'client', p }))];

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-10">
      <div className="mx-auto max-w-6xl">
        <Link className="text-sm font-semibold text-emerald-700 hover:underline" href="/admin">&larr; Admin panel</Link>
        <h1 className="mt-3 text-4xl font-bold">Identity verifications</h1>
        <p className="mt-2 text-slate-600">{items.length} profile(s) waiting. Check that the name and CNIC number match the images before approving.</p>
        <div className="mt-8 space-y-6">
          {items.length === 0 && <div className="panel p-10 text-center text-slate-500">Nothing to review right now.</div>}
          {items.map(({ kind, p }) => (
            <article className="panel grid gap-6 p-6 lg:grid-cols-[1fr_1.4fr]" key={`${kind}-${p.id}`}>
              <div className="space-y-2 text-sm">
                <span className="status">{kind === 'worker' ? 'Worker' : 'Employer'}</span>
                <h2 className="text-xl font-bold text-slate-900">{p.fullName}</h2>
                <p><span className="font-semibold">CNIC:</span> {p.cnicNumber}</p>
                <p><span className="font-semibold">Phone:</span> {p.phoneNumber}</p>
                <p><span className="font-semibold">E-mail:</span> {p.user.email}</p>
                <p><span className="font-semibold">Location:</span> {p.tehsil}, {p.district}, {p.province}</p>
                <p className="text-slate-500">Joined {formatDate(p.user.createdAt)}</p>
                <div className="pt-3"><VerificationReview kind={kind} profileId={p.id} /></div>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                {['front', 'back'].map((side) => (
                  <a href={`/api/admin/cnic/${kind}/${p.id}/${side}`} key={side} rel="noreferrer" target="_blank">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img alt={`CNIC ${side} of ${p.fullName}`} className="h-48 w-full rounded-xl border border-slate-200 bg-slate-100 object-contain" src={`/api/admin/cnic/${kind}/${p.id}/${side}`} />
                    <span className="mt-1 block text-center text-xs font-semibold text-slate-500">CNIC {side} (open full size)</span>
                  </a>
                ))}
              </div>
            </article>
          ))}
        </div>
      </div>
    </main>
  );
}
