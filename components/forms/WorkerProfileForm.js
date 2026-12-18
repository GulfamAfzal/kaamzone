'use client';

import { useActionState, useState, startTransition } from 'react';
import Link from 'next/link';
import { updateWorkerProfile } from '@/lib/actions/worker-actions.js';
import LocationSelect from '@/components/LocationSelect.js';
import { SKILLS } from '@/lib/data/skills.js';
import { PAYMENT_METHODS, accountHint } from '@/lib/data/payment-methods.js';

export default function WorkerProfileForm({ initial }) {
  const [state, dispatch, pending] = useActionState(updateWorkerProfile, undefined);
  const [skills, setSkills] = useState(initial?.skills || []);
  const [paymentType, setPaymentType] = useState(initial?.paymentType || '');
  const errors = state?.fieldErrors || {};
  const editing = Boolean(initial);

  const toggleSkill = (skill) => setSkills((prev) => prev.includes(skill) ? prev.filter((s) => s !== skill) : [...prev, skill]);

  // FE-06: submit without the automatic form reset, so typed values and chosen files stay after an error
  function onSubmit(event) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    startTransition(() => dispatch(formData));
  }

  return (
    <main className="min-h-screen bg-slate-50 p-4 md:p-8">
      <div className="mx-auto max-w-3xl rounded-2xl border-t-4 border-emerald-500 bg-white p-6 shadow-lg md:p-8">
        <div className="mb-6 flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="text-3xl font-bold text-slate-800">{editing ? 'Edit your worker profile' : 'Set up your worker profile'}</h1>
            <p className="mt-1 text-sm text-slate-500">{editing ? 'Change any field and save. Changing your name, CNIC number or CNIC images sends the profile for verification again.' : 'Complete your profile to start applying for jobs.'}</p>
          </div>
          {editing && <Link href="/dashboard/worker" className="text-sm font-semibold text-emerald-700 hover:underline">&larr; Back to dashboard</Link>}
        </div>

        {editing && (
          <p className={`mb-6 rounded-xl p-4 text-sm font-semibold ${initial.isVerified ? 'bg-emerald-50 text-emerald-800' : initial.rejectionReason ? 'bg-red-50 text-red-700' : 'bg-amber-50 text-amber-800'}`}>
            {initial.isVerified ? 'Verification status: Verified' : initial.rejectionReason ? `Verification rejected: ${initial.rejectionReason}. Please correct your details or upload new CNIC images.` : 'Verification status: Pending review by an administrator.'}
          </p>
        )}

        {state?.error && <p className="form-error mb-6" role="alert">{state.error}</p>}
        {state?.success && <p className="form-success mb-6" role="status">{state.success}</p>}

        <form className="space-y-8" onSubmit={onSubmit}>
          <section className="space-y-4">
            <h2 className="border-b border-slate-200 pb-2 text-lg font-bold text-slate-800">Personal information</h2>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div>
                <label className="field-label" htmlFor="fullName">Full name *</label>
                <input className="field" defaultValue={initial?.fullName} id="fullName" maxLength={80} name="fullName" placeholder="Enter your full name" required />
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
            <h2 className="border-b border-slate-200 pb-2 text-lg font-bold text-slate-800">Location</h2>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              <LocationSelect defaults={initial || {}} errors={errors} required />
            </div>
          </section>

          <section className="space-y-4">
            <h2 className="border-b border-slate-200 pb-2 text-lg font-bold text-slate-800">Skills (select at least one) *</h2>
            <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
              {SKILLS.map((skill) => (
                <label key={skill} className="flex cursor-pointer items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 p-3 text-sm hover:border-emerald-300">
                  {/* FE-01: no name here; the hidden field below sends all selected skills */}
                  <input checked={skills.includes(skill)} className="h-4 w-4" onChange={() => toggleSkill(skill)} type="checkbox" />
                  <span>{skill}</span>
                </label>
              ))}
            </div>
            <input name="skills" type="hidden" value={skills.join(',')} />
            {errors.skills && <p className="field-error">{errors.skills}</p>}
          </section>

          <section className="space-y-4">
            <h2 className="border-b border-slate-200 pb-2 text-lg font-bold text-slate-800">Payment information</h2>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div>
                <label className="field-label" htmlFor="paymentType">Payment method *</label>
                <select className="field" id="paymentType" name="paymentType" onChange={(e) => setPaymentType(e.target.value)} required value={paymentType}>
                  <option value="">Select payment method</option>
                  {PAYMENT_METHODS.map((type) => <option key={type} value={type}>{type}</option>)}
                </select>
                {errors.paymentType && <p className="field-error">{errors.paymentType}</p>}
              </div>
              <div>
                <label className="field-label" htmlFor="accountNumber">Account number *</label>
                <input className="field" defaultValue={initial?.accountNumber} id="accountNumber" maxLength={34} name="accountNumber" placeholder={paymentType === 'Bank' ? 'Account number or IBAN' : '03XXXXXXXXX'} required />
                <p className="field-hint">{accountHint(paymentType)}</p>
                {errors.accountNumber && <p className="field-error">{errors.accountNumber}</p>}
              </div>
            </div>
          </section>

          <section className="space-y-4">
            <h2 className="border-b border-slate-200 pb-2 text-lg font-bold text-slate-800">About you</h2>
            <div>
              <label className="field-label" htmlFor="bio">Bio * (20-500 characters)</label>
              <textarea className="field resize-y" defaultValue={initial?.bio} id="bio" maxLength={500} minLength={20} name="bio" placeholder="Describe your experience, work history, and what makes you a good worker..." required rows={4} />
              {errors.bio && <p className="field-error">{errors.bio}</p>}
            </div>
          </section>

          <section className="space-y-4">
            <h2 className="border-b border-slate-200 pb-2 text-lg font-bold text-slate-800">CNIC verification</h2>
            <div className="grid grid-cols-1 gap-4 rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 p-6 md:grid-cols-2">
              {[['cnicFront', 'CNIC front'], ['cnicBack', 'CNIC back']].map(([name, label]) => (
                <div key={name}>
                  <label className="field-label" htmlFor={name}>{label}{initial?.hasImages ? '' : ' *'}</label>
                  {/* FE-13: only the types the server accepts */}
                  <input accept="image/jpeg,image/png" className="w-full text-sm text-slate-600 file:mr-4 file:rounded-lg file:border-0 file:bg-emerald-50 file:px-4 file:py-2 file:text-sm file:font-semibold file:text-emerald-700" id={name} name={name} required={!initial?.hasImages} type="file" />
                  {errors[name] && <p className="field-error">{errors[name]}</p>}
                </div>
              ))}
            </div>
            <p className="field-hint">JPG or PNG, up to 5 MB each. {initial?.hasImages ? 'Leave empty to keep your current images.' : 'Our team checks these images before your profile is verified.'}</p>
          </section>

          <button className="btn-primary w-full py-4" disabled={pending} type="submit">
            {pending ? 'Saving...' : editing ? 'Save changes' : 'Submit profile for verification'}
          </button>
        </form>
      </div>
    </main>
  );
}
