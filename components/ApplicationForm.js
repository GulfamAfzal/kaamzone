'use client';

import Link from 'next/link';
import { useActionState, startTransition } from 'react';
import { applyForJob } from '@/lib/actions/application-actions.js';

export default function ApplicationForm({ jobId, applicationStatus, hasProfile, jobStatus }) {
  const [state, dispatch, pending] = useActionState(applyForJob, undefined);
  if (!hasProfile) return <div className="panel p-6 text-center"><p className="mb-4 text-slate-600">Complete your worker profile before applying.</p><Link className="btn-primary" href="/dashboard/worker/profile">Complete profile</Link></div>;
  if (applicationStatus || state?.success) {
    const status = applicationStatus || 'PENDING';
    return (
      <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-6">
        <p className="font-semibold text-emerald-900">Your application: {status.toLowerCase()}</p>
        <p className="mt-1 text-sm text-emerald-700">Track or withdraw it from your <Link className="underline" href="/dashboard/worker">worker dashboard</Link>.</p>
      </div>
    );
  }
  if (jobStatus !== 'OPEN') return <div className="panel p-6 text-slate-600">This job is no longer accepting applications.</div>;

  // Keep the typed cover note when the server returns an error
  function onSubmit(event) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    startTransition(() => dispatch(formData));
  }

  return (
    <div className="panel p-6">
      <h2 className="text-xl font-bold text-slate-950">Apply for this job</h2>
      {state?.error && <p className="form-error mt-4" role="alert">{state.error}</p>}
      <form className="mt-5 space-y-4" onSubmit={onSubmit}>
        <input name="jobId" type="hidden" value={jobId} />
        <div>
          <label className="field-label" htmlFor="message">Cover note</label>
          <textarea className="field min-h-32 resize-y" id="message" maxLength={500} minLength={10} name="message" placeholder="Summarize your relevant experience and availability." required />
          <p className="field-hint">10 to 500 characters</p>
        </div>
        <button className="btn-primary w-full" disabled={pending} type="submit">{pending ? 'Submitting application...' : 'Submit application'}</button>
      </form>
    </div>
  );
}
