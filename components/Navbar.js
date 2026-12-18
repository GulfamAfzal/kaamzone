'use client';
import Image from 'next/image';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

const links = [['Jobs', '/jobs'], ['Workers', '/workers'], ['About', '/about']];
export default function Navbar() {
  const pathname = usePathname();
  return <nav className="sticky top-0 z-50 border-b border-white/10 bg-emerald-950/95 text-white shadow-lg backdrop-blur" aria-label="Primary navigation">
    <div className="mx-auto flex min-h-18 max-w-7xl items-center justify-between gap-4 px-4 py-3">
      <Link className="flex min-w-0 items-center gap-2 sm:gap-3" href="/"><Image alt="" className="h-9 w-9 shrink-0 rounded-xl bg-white object-contain sm:h-[42px] sm:w-[42px]" height={42} priority src="/logo.jpg" width={42}/><span className="text-sm font-black tracking-tight sm:text-xl">KAAM<span className="text-amber-400">ZONE</span></span></Link>
      <div className="hidden items-center gap-1 md:flex">{links.map(([label, href]) => <Link className={`rounded-lg px-4 py-2 text-sm font-semibold ${pathname === href ? 'bg-emerald-700' : 'text-emerald-100 hover:bg-white/10 hover:text-white'}`} href={href} key={href}>{label}</Link>)}</div>
      <div className="flex items-center gap-2">
        <Link className="hidden rounded-lg px-3 py-2 text-sm font-semibold text-emerald-100 hover:bg-white/10 sm:block" href="/login">Sign in</Link>
        <Link className="rounded-lg bg-amber-400 px-3 py-2 text-sm font-bold text-emerald-950 hover:bg-amber-300 sm:px-4" href="/dashboard">Dashboard</Link>
        <details className="relative md:hidden"><summary className="list-none rounded-lg border border-white/20 px-3 py-2 text-sm font-bold">Menu</summary><div className="absolute right-0 top-12 w-52 rounded-xl border border-slate-200 bg-white p-2 text-slate-900 shadow-xl">{links.map(([label, href]) => <Link className="block rounded-lg px-3 py-2 text-sm font-semibold hover:bg-slate-100" href={href} key={href}>{label}</Link>)}<Link className="block rounded-lg px-3 py-2 text-sm font-semibold hover:bg-slate-100 sm:hidden" href="/login">Sign in</Link></div></details>
      </div>
    </div>
  </nav>;
}
