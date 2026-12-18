'use client';
import { useActionState } from 'react';
import { updateApplicationStatus } from '@/lib/actions/application-actions.js';

const OPTIONS = [
  ['PENDING', 'Pending'], ['REVIEWING', 'Reviewing'], ['SHORTLISTED', 'Shortlisted'],
  ['INTERVIEW', 'Interview'], ['ACCEPTED', 'Accept (hire)'], ['REJECTED', 'Reject'],
];

// MF-01: employer changes an applicant's stage.
export default function ApplicantStatusForm({ applicationId, status, disabled }) {
  const [state, formAction, pending] = useActionState(updateApplicationStatus, undefined);
  return (
    <form action={formAction} className="flex flex-col gap-2 sm:flex-row sm:items-center">
      <input name="applicationId" type="hidden" value={applicationId} />
      <label className="sr-only" htmlFor={`status-${applicationId}`}>Application status</label>
      <select className="field py-2 sm:w-48" defaultValue={status} disabled={disabled || pending} id={`status-${applicationId}`} name="status">
        {OPTIONS.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
      </select>
      <button className="btn-primary py-2" disabled={disabled || pending} type="submit">{pending ? 'Saving...' : 'Update'}</button>
      {state?.error && <span className="text-xs font-semibold text-red-700" role="alert">{state.error}</span>}
      {state?.success && <span className="text-xs font-semibold text-emerald-700" role="status">{state.success}</span>}
    </form>
  );
}
