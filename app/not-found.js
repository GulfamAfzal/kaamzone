import Link from 'next/link';

export const metadata = { title: 'Page not found' };

// FE-20
export default function NotFound() {
  return (
    <main className="flex min-h-[60vh] items-center justify-center bg-slate-50 px-4">
      <div className="panel max-w-md p-10 text-center">
        <p className="eyebrow">404</p>
        <h1 className="mt-2 text-3xl font-bold text-slate-900">Page not found</h1>
        <p className="mt-3 text-slate-600">The page or job you are looking for does not exist or was removed.</p>
        <div className="mt-6 flex justify-center gap-3"><Link className="btn-primary" href="/">Home</Link><Link className="btn-secondary" href="/jobs">Browse jobs</Link></div>
      </div>
    </main>
  );
}
