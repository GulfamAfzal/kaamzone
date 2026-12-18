// FE-20
export default function Loading() {
  return (
    <main className="flex min-h-[60vh] items-center justify-center bg-slate-50" aria-busy="true">
      <p className="animate-pulse text-sm font-semibold text-slate-500" role="status">Loading...</p>
    </main>
  );
}
