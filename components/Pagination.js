import Link from 'next/link';

// Keeps the current filters and changes only the page number.
export default function Pagination({ basePath, params, page, pages }) {
  if (pages <= 1) return null;
  const link = (n) => {
    const query = new URLSearchParams(Object.entries(params).filter(([, v]) => v));
    query.set('page', String(n));
    return `${basePath}?${query}`;
  };
  return (
    <nav aria-label="Pages" className="mt-8 flex items-center justify-between">
      {page > 1 ? <Link className="btn-secondary" href={link(page - 1)}>Previous</Link> : <span />}
      <span className="text-sm text-slate-600">Page {page} of {pages}</span>
      {page < pages ? <Link className="btn-secondary" href={link(page + 1)}>Next</Link> : <span />}
    </nav>
  );
}
