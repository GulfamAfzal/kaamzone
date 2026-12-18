export default function PublicPage({ eyebrow, title, intro, children }) {
  return (
    <main className="min-h-[70vh] bg-slate-50">
      <header className="bg-emerald-950 px-4 py-16 text-white">
        <div className="mx-auto max-w-4xl"><p className="text-xs font-bold uppercase tracking-[.18em] text-emerald-300">{eyebrow}</p><h1 className="mt-3 text-4xl font-bold md:text-5xl">{title}</h1><p className="mt-5 max-w-2xl text-lg leading-8 text-emerald-100">{intro}</p></div>
      </header>
      <div className="prose-content mx-auto max-w-4xl px-4 py-12">{children}</div>
    </main>
  );
}
