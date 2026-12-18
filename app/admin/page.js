import { auth } from '@/auth.js';
import { db } from '@/lib/db.js';
import { setAccountStatus } from '@/lib/actions/admin-actions.js';
export const metadata = { title: 'Administration' };
export default async function AdminPage() {
  await auth();
  const [users, jobs, applications, workers, recentUsers] = await Promise.all([
    db.user.count(), db.job.count(), db.application.count(), db.workerProfile.count(),
    db.user.findMany({ orderBy: { createdAt: 'desc' }, take: 20, select: { id: true, email: true, role: true, isActive: true, createdAt: true } }),
  ]);
  const stats = [['Users', users], ['Jobs', jobs], ['Applications', applications], ['Worker profiles', workers]];
  return <main className="min-h-screen bg-slate-50 px-4 py-10"><div className="mx-auto max-w-6xl"><p className="eyebrow">Protected administration</p><h1 className="mt-2 text-4xl font-bold">Platform overview</h1><div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{stats.map(([label, value]) => <div className="panel p-6" key={label}><p className="text-sm font-semibold text-slate-500">{label}</p><p className="mt-2 text-3xl font-black text-emerald-700">{value}</p></div>)}</div><section className="panel mt-8 overflow-hidden"><div className="border-b border-slate-200 p-6"><h2 className="text-xl font-bold">Recent accounts</h2></div><div className="overflow-x-auto"><table className="w-full text-left text-sm"><thead className="bg-slate-50 text-xs uppercase text-slate-500"><tr><th className="p-4">Account</th><th className="p-4">Role</th><th className="p-4">Joined</th><th className="p-4">Status</th><th className="p-4">Action</th></tr></thead><tbody>{recentUsers.map(user => <tr className="border-t border-slate-100" key={user.id}><td className="p-4 font-semibold">{user.email}</td><td className="p-4">{user.role.replace('_',' ')}</td><td className="p-4">{new Intl.DateTimeFormat('en-PK').format(user.createdAt)}</td><td className="p-4">{user.isActive ? 'Active' : 'Suspended'}</td><td className="p-4"><form action={setAccountStatus}><input name="userId" type="hidden" value={user.id}/><input name="active" type="hidden" value={String(!user.isActive)}/><button className="btn-secondary py-2" type="submit">{user.isActive ? 'Suspend' : 'Activate'}</button></form></td></tr>)}</tbody></table></div></section></div></main>;
}
