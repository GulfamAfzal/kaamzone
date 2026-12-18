'use client';
import Image from 'next/image';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { logout } from '@/lib/actions/auth-actions.js';

const publicLinks = [['Jobs', '/jobs'], ['Workers', '/workers'], ['About', '/about']];

// MF-05, MF-14, FE-07: menu depends on who is signed in.
const roleLinks = {
  WORKER: [['Dashboard', '/dashboard/worker'], ['My profile', '/dashboard/worker/profile'], ['Saved jobs', '/dashboard/saved']],
  JOB_PROVIDER: [['Dashboard', '/dashboard/client'], ['Post a job', '/dashboard/client/post-job'], ['Manage jobs', '/dashboard/client/jobs'], ['My profile', '/dashboard/client/setup']],
  ADMIN: [['Admin panel', '/admin'], ['Verifications', '/admin/verifications']],
};
const roleLabel = { WORKER: 'Worker', JOB_PROVIDER: 'Employer', ADMIN: 'Administrator' };

export default function Navbar({ user }) {
  const pathname = usePathname();
  const accountLinks = user ? roleLinks[user.role] || [] : [];
  const linkClass = (href) => `rounded-lg px-4 py-2 text-sm font-semibold ${pathname === href ? 'bg-emerald-700' : 'text-emerald-100 hover:bg-white/10 hover:text-white'}`;

  return (
    <nav className="sticky top-0 z-50 border-b border-white/10 bg-emerald-950/95 text-white shadow-lg backdrop-blur" aria-label="Primary navigation">
      <div className="mx-auto flex min-h-18 max-w-7xl items-center justify-between gap-4 px-4 py-3">
        <Link className="flex min-w-0 items-center gap-2 sm:gap-3" href="/">
          <Image alt="" className="h-9 w-9 shrink-0 rounded-xl bg-white object-contain sm:h-[42px] sm:w-[42px]" height={42} priority src="/logo.jpg" width={42} />
          <span className="text-sm font-black tracking-tight sm:text-xl">KAAM<span className="text-amber-400">ZONE</span></span>
        </Link>

        <div className="hidden items-center gap-1 md:flex">
          {publicLinks.map(([label, href]) => <Link className={linkClass(href)} href={href} key={href}>{label}</Link>)}
        </div>

        <div className="flex items-center gap-2">
          {user ? (
            <details className="relative">
              <summary className="flex cursor-pointer list-none items-center gap-2 rounded-lg bg-amber-400 px-3 py-2 text-sm font-bold text-emerald-950 hover:bg-amber-300">
                <span className="hidden max-w-[160px] truncate sm:inline">{user.email}</span>
                <span className="sm:hidden">Account</span>
                <span aria-hidden="true">▾</span>
              </summary>
              <div className="absolute right-0 top-12 w-60 rounded-xl border border-slate-200 bg-white p-2 text-slate-900 shadow-xl">
                <p className="px-3 pb-2 pt-1 text-xs font-bold uppercase tracking-wider text-slate-500">{roleLabel[user.role] || 'Account'}</p>
                {accountLinks.map(([label, href]) => <Link className="block rounded-lg px-3 py-2 text-sm font-semibold hover:bg-slate-100" href={href} key={href}>{label}</Link>)}
                <div className="my-1 border-t border-slate-100 md:hidden" />
                {publicLinks.map(([label, href]) => <Link className="block rounded-lg px-3 py-2 text-sm font-semibold hover:bg-slate-100 md:hidden" href={href} key={`m-${href}`}>{label}</Link>)}
                <form action={logout} className="mt-1 border-t border-slate-100 pt-1">
                  <button className="block w-full rounded-lg px-3 py-2 text-left text-sm font-semibold text-red-700 hover:bg-red-50" type="submit">Log out</button>
                </form>
              </div>
            </details>
          ) : (
            <>
              <Link className="hidden rounded-lg px-3 py-2 text-sm font-semibold text-emerald-100 hover:bg-white/10 sm:block" href="/login">Sign in</Link>
              <Link className="rounded-lg bg-amber-400 px-3 py-2 text-sm font-bold text-emerald-950 hover:bg-amber-300 sm:px-4" href="/register">Join free</Link>
              <details className="relative md:hidden">
                <summary className="list-none rounded-lg border border-white/20 px-3 py-2 text-sm font-bold">Menu</summary>
                <div className="absolute right-0 top-12 w-52 rounded-xl border border-slate-200 bg-white p-2 text-slate-900 shadow-xl">
                  {publicLinks.map(([label, href]) => <Link className="block rounded-lg px-3 py-2 text-sm font-semibold hover:bg-slate-100" href={href} key={href}>{label}</Link>)}
                  <Link className="block rounded-lg px-3 py-2 text-sm font-semibold hover:bg-slate-100" href="/login">Sign in</Link>
                </div>
              </details>
            </>
          )}
        </div>
      </div>
    </nav>
  );
}
