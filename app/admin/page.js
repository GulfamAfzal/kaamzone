import Link from 'next/link';
import { requireUser } from '@/lib/session.js';
import { db } from '@/lib/db.js';
import { setAccountStatus } from '@/lib/actions/admin-actions.js';
import ActionButton from '@/components/ActionButton.js';
import { formatDate } from '@/lib/format.js';

export const metadata = { title: 'Admin' };
const PAGE_SIZE = 20;

export default async function AdminPage({ searchParams }) {
  const session = await requireUser(['ADMIN']);
  const { q = '', page = '1' } = await searchParams;
  const current = Math.max(1, Number.parseInt(page, 10) || 1);
  const where = q ? { email: { contains: q.trim() } } : {};
  const pendingWhere = { isVerified: false, rejectionReason: null, cnicImages: { not: null } };

  const [users, jobs, applications, workers, pendingWorkers, pendingClients, accountTotal, accounts] = await Promise.all([
    db.user.count(), db.job.count(), db.application.count(), db.workerProfile.count(),
    db.workerProfile.count({ where: pendingWhere }), db.clientProfile.count({ where: pendingWhere }),
    db.user.count({ where }),
    db.user.findMany({ where, orderBy: { createdAt: 'desc' }, skip: (current - 1) * PAGE_SIZE, take: PAGE_SIZE, select: { id: true, email: true, role: true, isActive: true, createdAt: true } }),
  ]);
  const pending = pendingWorkers + pendingClients;
  const pages = Math.max(1, Math.ceil(accountTotal / PAGE_SIZE));
  const pageLink = (n) => `/admin?${new URLSearchParams({ ...(q ? { q } : {}), page: String(n) })}`;

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-10">
      <div className="mx-auto max-w-6xl">
        <p className="eyebrow">Protected administration</p>
        <h1 className="mt-2 text-4xl font-bold">Platform overview</h1>

        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {[['Users', users], ['Jobs', jobs], ['Applications', applications], ['Worker profiles', workers]].map(([label, value]) => (
            <div className="panel p-6" key={label}><p className="text-sm font-semibold text-slate-500">{label}</p><p className="mt-2 text-3xl font-black text-emerald-700">{value}</p></div>
          ))}
          <Link className={`rounded-2xl p-6 ${pending ? 'bg-amber-100 text-amber-900' : 'panel'}`} href="/admin/verifications">
            <p className="text-sm font-semibold">Waiting for verification</p><p className="mt-2 text-3xl font-black">{pending}</p><p className="mt-1 text-xs font-bold underline">Review now</p>
          </Link>
        </div>

        <section className="panel mt-8 overflow-hidden">
          <div className="flex flex-col gap-3 border-b border-slate-200 p-6 sm:flex-row sm:items-center sm:justify-between">
            <h2 className="text-xl font-bold">Accounts ({accountTotal})</h2>
            <form className="flex gap-2" method="get">
              <label className="sr-only" htmlFor="q">Search by e-mail</label>
              <input className="field py-2" defaultValue={q} id="q" name="q" placeholder="Search by e-mail" />
              <button className="btn-secondary py-2" type="submit">Search</button>
            </form>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500"><tr><th className="p-4">Account</th><th className="p-4">Role</th><th className="p-4">Joined</th><th className="p-4">Status</th><th className="p-4">Action</th></tr></thead>
              <tbody>
                {accounts.map((user) => (
                  <tr className="border-t border-slate-100" key={user.id}>
                    <td className="p-4 font-semibold">{user.email}</td>
                    <td className="p-4">{user.role.replace('_', ' ')}</td>
                    <td className="p-4">{formatDate(user.createdAt)}</td>
                    <td className="p-4">{user.isActive ? 'Active' : 'Suspended'}</td>
                    <td className="p-4">
                      {user.id === session.user.id ? <span className="text-xs text-slate-400">This is you</span> : (
                        <ActionButton action={setAccountStatus} className="btn-secondary py-2" confirmText={user.isActive ? `Suspend ${user.email}?` : undefined} fields={{ userId: user.id, active: String(!user.isActive) }} label={user.isActive ? 'Suspend' : 'Activate'} />
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {pages > 1 && (
            <div className="flex items-center justify-between border-t border-slate-200 p-4 text-sm">
              {current > 1 ? <Link className="btn-secondary py-2" href={pageLink(current - 1)}>Previous</Link> : <span />}
              <span>Page {current} of {pages}</span>
              {current < pages ? <Link className="btn-secondary py-2" href={pageLink(current + 1)}>Next</Link> : <span />}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
