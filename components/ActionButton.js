'use client';
import { useActionState } from 'react';

// A one-button form for a server action that returns { success } or { error } (BE-11).
export default function ActionButton({ action, fields = {}, label, pendingLabel = 'Working...', className = 'btn-secondary', confirmText }) {
  const [state, formAction, pending] = useActionState(action, undefined);
  return (
    <form
      action={formAction}
      className="inline-flex flex-col gap-1"
      onSubmit={(e) => { if (confirmText && !window.confirm(confirmText)) e.preventDefault(); }}
    >
      {Object.entries(fields).map(([name, value]) => <input key={name} name={name} type="hidden" value={value} />)}
      <button className={className} disabled={pending} type="submit">{pending ? pendingLabel : label}</button>
      {state?.error && <span className="text-xs font-semibold text-red-700" role="alert">{state.error}</span>}
      {state?.success && <span className="text-xs font-semibold text-emerald-700" role="status">{state.success}</span>}
    </form>
  );
}
