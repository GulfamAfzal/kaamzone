'use client';
import { useActionState } from 'react';
import { submitReview } from '@/lib/actions/review-actions.js';

// MF-17: one review per person per completed job.
export default function ReviewForm({ applicationId, targetLabel, existing }) {
  const [state, formAction, pending] = useActionState(submitReview, undefined);
  if (existing) return <p className="text-sm text-slate-600">You rated {targetLabel} {existing.rating}/5{existing.comment ? `: "${existing.comment}"` : '.'}</p>;
  if (state?.success) return <p className="form-success" role="status">{state.success}</p>;
  return (
    <form action={formAction} className="space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-4">
      <input name="applicationId" type="hidden" value={applicationId} />
      <fieldset>
        <legend className="field-label">Rate {targetLabel}</legend>
        <div className="flex gap-3">
          {[1, 2, 3, 4, 5].map((n) => (
            <label className="flex cursor-pointer items-center gap-1 text-sm" key={n}>
              <input name="rating" required type="radio" value={n} /> {n}★
            </label>
          ))}
        </div>
      </fieldset>
      <label className="sr-only" htmlFor={`comment-${applicationId}`}>Comment</label>
      <textarea className="field resize-y" id={`comment-${applicationId}`} maxLength={500} name="comment" placeholder="Optional comment (max 500 characters)" rows={2} />
      <button className="btn-primary py-2" disabled={pending} type="submit">{pending ? 'Saving...' : 'Submit review'}</button>
      {state?.error && <p className="form-error" role="alert">{state.error}</p>}
    </form>
  );
}
