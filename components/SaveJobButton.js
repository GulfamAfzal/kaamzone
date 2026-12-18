'use client';
import { useState, useTransition } from 'react';
import { toggleSavedJob } from '@/lib/actions/saved-actions.js';
export default function SaveJobButton({ jobId, initialSaved }) {
  const [saved, setSaved] = useState(initialSaved);
  const [message, setMessage] = useState('');
  const [pending, startTransition] = useTransition();
  function toggle() { startTransition(async () => { const result = await toggleSavedJob(jobId); if (result?.error) setMessage(result.error); else { setSaved(result.saved); setMessage(result.saved ? 'Saved to your dashboard.' : 'Removed from saved jobs.'); } }); }
  return <div><button className="btn-secondary w-full" disabled={pending} onClick={toggle} type="button">{pending ? 'Saving...' : saved ? 'Remove saved job' : 'Save job'}</button>{message && <p className="mt-2 text-xs text-slate-600" role="status">{message}</p>}</div>;
}
