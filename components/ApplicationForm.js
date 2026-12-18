'use client';

import Link from 'next/link';
import { useActionState } from 'react';
import { useFormStatus } from 'react-dom';
import { applyForJob } from '@/lib/actions/application-actions.js';

function SubmitButton() {
  const { pending } = useFormStatus();
  return <button className="btn-primary w-full" disabled={pending}>{pending ? 'Submitting application...' : 'Submit application'}</button>;
}

export default function ApplicationForm({ jobId, hasApplied, hasProfile, jobStatus }) {
  const [state, action] = useActionState(applyForJob, undefined);
  if (!hasProfile) return <div className="panel p-6 text-center"><p className="mb-4 text-slate-600">Complete your worker profile before applying.</p><Link className="btn-primary inline-flex" href="/dashboard/worker/profile">Complete profile</Link></div>;
  if (jobStatus !== 'OPEN') return <div className="panel p-6 text-slate-600">This job is no longer accepting applications.</div>;
  if (hasApplied || state?.success) return <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-6"><p className="font-semibold text-emerald-900">Application submitted</p><p className="mt-1 text-sm text-emerald-700">Track its progress from your worker dashboard.</p></div>;
  return (
    <div className="panel p-6">
      <h2 className="text-xl font-bold text-slate-950">Apply for this job</h2>
      {state?.error && <p className="form-error mt-4" role="alert">{state.error}</p>}
      <form action={action} className="mt-5 space-y-4">
        <input name="jobId" type="hidden" value={jobId} />
        <div><label className="field-label" htmlFor="message">Cover note</label><textarea className="field min-h-32 resize-y" id="message" maxLength={500} minLength={10} name="message" placeholder="Summarize your relevant experience and availability." required /><p className="mt-1 text-xs text-slate-500">10–500 characters</p></div>
        <SubmitButton />
      </form>
    </div>
  );
}
