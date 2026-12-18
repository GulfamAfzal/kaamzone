'use client';
import { useActionState } from 'react';
import { reviewVerification } from '@/lib/actions/admin-actions.js';

export default function VerificationReview({ kind, profileId }) {
  const [state, formAction, pending] = useActionState(reviewVerification, undefined);
  if (state?.success) return <p className="form-success" role="status">{state.success}</p>;
  return (
    <form action={formAction} className="space-y-3">
      <input name="kind" type="hidden" value={kind} />
      <input name="profileId" type="hidden" value={profileId} />
      <label className="field-label" htmlFor={`reason-${profileId}`}>Reason (needed only to reject)</label>
      <input className="field" id={`reason-${profileId}`} maxLength={300} name="reason" placeholder="e.g. CNIC image is blurry" />
      <div className="flex flex-wrap gap-2">
        <button className="btn-primary" disabled={pending} name="decision" type="submit" value="approve">Approve</button>
        <button className="btn-secondary text-red-700" disabled={pending} name="decision" type="submit" value="reject">Reject</button>
      </div>
      {state?.error && <p className="form-error" role="alert">{state.error}</p>}
    </form>
  );
}
