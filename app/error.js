'use client';
import Link from 'next/link';

// FE-20: friendly message instead of a blank or crashed page
export default function ErrorPage({ reset }) {
  return (
    <main className="flex min-h-[60vh] items-center justify-center bg-slate-50 px-4">
      <div className="panel max-w-md p-10 text-center">
        <h1 className="text-3xl font-bold text-slate-900">Something went wrong</h1>
        <p className="mt-3 text-slate-600">We could not load this page. Please try again in a moment.</p>
        <div className="mt-6 flex justify-center gap-3"><button className="btn-primary" onClick={() => reset()} type="button">Try again</button><Link className="btn-secondary" href="/">Home</Link></div>
      </div>
    </main>
  );
}
