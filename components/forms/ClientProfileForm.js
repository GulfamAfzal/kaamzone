'use client';

import { useActionState, useEffect, useState, startTransition } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { saveClientProfile } from '@/lib/actions/profile-actions.js';
import LocationSelect from '@/components/LocationSelect.js';
import { PAYMENT_METHODS, accountHint } from '@/lib/data/payment-methods.js';

export default function ClientProfileForm({ initial }) {
  const router = useRouter();
  const [state, dispatch, pending] = useActionState(saveClientProfile, undefined);
  const [paymentType, setPaymentType] = useState(PAYMENT_METHODS.includes(initial?.paymentType) ? initial.paymentType : '');
  const errors = state?.fieldErrors || {};
  const editing = Boolean(initial);

  useEffect(() => {
    if (state?.created) router.push('/dashboard/client');
  }, [state, router]);

  function onSubmit(event) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    startTransition(() => dispatch(formData));
  }

  return (
    <main className="min-h-screen bg-slate-50 p-4 md:p-8">
      <div className="mx-auto max-w-2xl rounded-2xl border-t-4 border-emerald-500 bg-white p-6 shadow-lg md:p-8">
        <div className="mb-6 flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="text-3xl font-bold text-slate-800">{editing ? 'Edit employer profile' : 'Set up your employer profile'}</h1>
            <p className="mt-1 text-sm text-slate-500">Your identity is checked by an administrator before your profile shows as verified.</p>
          </div>
          {editing && <Link className="text-sm font-semibold text-emerald-700 hover:underline" href="/dashboard/client">&larr; Back to dashboard</Link>}
        </div>

        {editing && (
          <p className={`mb-6 rounded-xl p-4 text-sm font-semibold ${initial.isVerified ? 'bg-emerald-50 text-emerald-800' : initial.rejectionReason ? 'bg-red-50 text-red-700' : 'bg-amber-50 text-amber-800'}`}>
            {initial.isVerified ? 'Verification status: Verified' : initial.rejectionReason ? `Verification rejected: ${initial.rejectionReason}` : 'Verification status: Pending review'}
          </p>
        )}
        {state?.error && <p className="form-error mb-6" role="alert">{state.error}</p>}
        {state?.success && !state.created && <p className="form-success mb-6" role="status">{state.success}</p>}

        <form className="space-y-8" onSubmit={onSubmit}>
          <section className="space-y-4">
            <h2 className="border-b border-slate-200 pb-2 text-lg font-bold text-slate-800">1. Personal identity</h2>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div>
                <label className="field-label" htmlFor="fullName">Full name *</label>
                <input className="field" defaultValue={initial?.fullName} id="fullName" maxLength={80} name="fullName" required />
                {errors.fullName && <p className="field-error">{errors.fullName}</p>}
              </div>
              <div>
                <label className="field-label" htmlFor="cnicNumber">CNIC number *</label>
                <input className="field" defaultValue={initial?.cnicNumber} id="cnicNumber" inputMode="numeric" maxLength={13} name="cnicNumber" pattern="\d{13}" placeholder="13 digits without dashes" required />
                {errors.cnicNumber && <p className="field-error">{errors.cnicNumber}</p>}
              </div>
            </div>
            <div>
              <label className="field-label" htmlFor="phoneNumber">Mobile number *</label>
              <input className="field" defaultValue={initial?.phoneNumber} id="phoneNumber" inputMode="numeric" maxLength={11} name="phoneNumber" pattern="03\d{9}" placeholder="03XXXXXXXXX" required />
              {errors.phoneNumber && <p className="field-error">{errors.phoneNumber}</p>}
            </div>
          </section>

          <section className="space-y-4">
            <h2 className="border-b border-slate-200 pb-2 text-lg font-bold text-slate-800">2. Payment account</h2>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div>
                <label className="field-label" htmlFor="paymentType">Payment method *</label>
                <select className="field" id="paymentType" name="paymentType" onChange={(e) => setPaymentType(e.target.value)} required value={paymentType}>
                  <option value="">Select payment method</option>
                  {PAYMENT_METHODS.map((m) => <option key={m} value={m}>{m}</option>)}
                </select>
                {errors.paymentType && <p className="field-error">{errors.paymentType}</p>}
              </div>
              <div>
                <label className="field-label" htmlFor="accountNumber">Account number *</label>
                <input className="field" defaultValue={initial?.accountNumber} id="accountNumber" maxLength={34} name="accountNumber" required />
                <p className="field-hint">{accountHint(paymentType)}</p>
                {errors.accountNumber && <p className="field-error">{errors.accountNumber}</p>}
              </div>
            </div>
          </section>

          <section className="space-y-4">
            <h2 className="border-b border-slate-200 pb-2 text-lg font-bold text-slate-800">3. Business location</h2>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              <LocationSelect defaults={initial || {}} errors={errors} required />
            </div>
          </section>

          <section className="space-y-4">
            <h2 className="border-b border-slate-200 pb-2 text-lg font-bold text-slate-800">4. CNIC images</h2>
            <div className="grid grid-cols-1 gap-4 rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 p-6 md:grid-cols-2">
              {[['cnicFront', 'CNIC front'], ['cnicBack', 'CNIC back']].map(([name, label]) => (
                <div key={name}>
                  <label className="field-label" htmlFor={name}>{label}{initial?.hasImages ? '' : ' *'}</label>
                  <input accept="image/jpeg,image/png" className="w-full text-sm text-slate-600 file:mr-4 file:rounded-lg file:border-0 file:bg-emerald-50 file:px-4 file:py-2 file:text-sm file:font-semibold file:text-emerald-700" id={name} name={name} required={!initial?.hasImages} type="file" />
                  {errors[name] && <p className="field-error">{errors[name]}</p>}
                </div>
              ))}
            </div>
            <p className="field-hint">JPG or PNG, up to 5 MB each. {initial?.hasImages ? 'Leave empty to keep your current images.' : ''}</p>
          </section>

          <button className="btn-primary w-full py-4" disabled={pending} type="submit">{pending ? 'Saving...' : editing ? 'Save changes' : 'Save profile'}</button>
        </form>
      </div>
    </main>
  );
}
