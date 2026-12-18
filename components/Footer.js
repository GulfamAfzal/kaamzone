import Link from 'next/link';

const groups = [
  ['Marketplace', [['Browse jobs', '/jobs'], ['Find workers', '/workers'], ['Post a job', '/dashboard/client/post-job']]],
  ['Company', [['About', '/about'], ['Contact', '/contact'], ['FAQ', '/faq']]],
  ['Legal', [['Terms', '/terms'], ['Privacy', '/privacy'], ['Community guidelines', '/guidelines']]],
];

export default function Footer() {
  return (
    <footer className="bg-slate-950 px-4 py-14 text-slate-300">
      <div className="mx-auto grid max-w-7xl gap-10 md:grid-cols-[1.4fr_2fr]">
        <div><Link className="text-xl font-black tracking-tight text-white" href="/">KAAM<span className="text-amber-400">ZONE</span></Link><p className="mt-4 max-w-sm text-sm leading-6 text-slate-400">A trusted marketplace for local work and skilled services across Pakistan.</p></div>
        <div className="grid grid-cols-2 gap-8 sm:grid-cols-3">{groups.map(([title, links]) => <div key={title}><h2 className="text-sm font-bold text-white">{title}</h2><ul className="mt-4 space-y-3 text-sm">{links.map(([label, href]) => <li key={href}><Link className="hover:text-white" href={href}>{label}</Link></li>)}</ul></div>)}</div>
      </div>
      <div className="mx-auto mt-12 max-w-7xl border-t border-white/10 pt-6 text-xs text-slate-500">© {new Date().getFullYear()} Kaamzone. Built for dignified work and safer hiring.</div>
    </footer>
  );
}
