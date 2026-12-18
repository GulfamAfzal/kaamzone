'use client';

import { useActionState, useState, startTransition } from 'react';
import Link from 'next/link';
import { createJob, updateJob } from '@/lib/actions/job-actions.js';
import LocationSelect from '@/components/LocationSelect.js';
import { JOB_CATEGORIES } from '@/lib/data/skills.js';

// Used for both posting (MF-01 flow) and editing (MF-09) a job.
export default function JobForm({ initial, jobId }) {
  const editing = Boolean(jobId);
  const [state, dispatch, pending] = useActionState(editing ? updateJob : createJob, undefined);
  const [days, setDays] = useState(initial?.totalDays ?? '');
  const [salary, setSalary] = useState(initial?.salaryPerDay ?? '');
  const errors = state?.fieldErrors || {};
  const total = Number(days) > 0 && Number(salary) > 0 ? Number(days) * Number(salary) : 0;
  const today = new Date().toISOString().slice(0, 10);

  // FE-06: no automatic form reset, so values stay after a server error
  function onSubmit(event) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    startTransition(() => dispatch(formData));
  }

  const err = (name) => errors[name] && <p className="field-error">{errors[name]}</p>;

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-8">
      <div className="mx-auto max-w-3xl">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="eyebrow">Employer workspace</p>
            <h1 className="mt-1 text-3xl font-bold text-slate-900">{editing ? 'Edit job' : 'Post a job'}</h1>
          </div>
          <Link className="text-sm font-semibold text-emerald-700 hover:underline" href={editing ? `/dashboard/client/jobs/${jobId}` : '/dashboard/client'}>&larr; Back</Link>
        </div>

        {/* FE-02: the general error is always visible */}
        {state?.error && <p className="form-error mb-5" role="alert">{state.error}</p>}

        <form className="space-y-5" onSubmit={onSubmit}>
          {editing && <input name="jobId" type="hidden" value={jobId} />}

          <section className="panel space-y-4 p-6">
            <h2 className="text-lg font-bold text-slate-900">1. Job details</h2>
            <div>
              <label className="field-label" htmlFor="title">Job title * (5-80 characters)</label>
              <input className="field" defaultValue={initial?.title} id="title" maxLength={80} minLength={5} name="title" placeholder="e.g. Need an experienced mason for house renovation" required />
              {err('title')}
            </div>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div>
                <label className="field-label" htmlFor="category">Category *</label>
                <select className="field" defaultValue={initial?.category || ''} id="category" name="category" required>
                  <option disabled value="">Choose a category</option>
                  {JOB_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
                {err('category')}
              </div>
              <div>
                <label className="field-label" htmlFor="urgency">Priority *</label>
                <select className="field" defaultValue={initial?.urgency || 'Standard'} id="urgency" name="urgency" required>
                  <option value="Standard">Standard</option>
                  <option value="Urgent">Urgent</option>
                </select>
                {err('urgency')}
              </div>
            </div>
          </section>

          <section className="panel space-y-4 p-6">
            <h2 className="text-lg font-bold text-slate-900">2. Timing and daily salary</h2>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              <div>
                <label className="field-label" htmlFor="startDate">Start date *</label>
                <input className="field" defaultValue={initial?.startDate} id="startDate" min={editing ? undefined : today} name="startDate" required type="date" />
                {err('startDate')}
              </div>
              <div>
                <label className="field-label" htmlFor="startTime">Start time *</label>
                <input className="field" defaultValue={initial?.startTime} id="startTime" name="startTime" required type="time" />
                {err('startTime')}
              </div>
              <div>
                <label className="field-label" htmlFor="workHours">Hours per day * (1-24)</label>
                <input className="field" defaultValue={initial?.workHours} id="workHours" max={24} min={1} name="workHours" required step={1} type="number" />
                {err('workHours')}
              </div>
            </div>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div>
                <label className="field-label" htmlFor="totalDays">Number of days * (1-365)</label>
                <input className="field" id="totalDays" max={365} min={1} name="totalDays" onChange={(e) => setDays(e.target.value)} required step={1} type="number" value={days} />
                {err('totalDays')}
              </div>
              <div>
                <label className="field-label" htmlFor="salaryPerDay">Salary per day (PKR) * (min 500)</label>
                <input className="field" id="salaryPerDay" max={100000} min={500} name="salaryPerDay" onChange={(e) => setSalary(e.target.value)} required step={1} type="number" value={salary} />
                {err('salaryPerDay')}
              </div>
            </div>
            <p className="rounded-xl bg-emerald-50 p-4 text-sm font-semibold text-emerald-900">
              Total budget: PKR {total.toLocaleString()} <span className="font-normal text-emerald-700">(days × daily salary, calculated again on the server)</span>
            </p>
          </section>

          <section className="panel space-y-4 p-6">
            <h2 className="text-lg font-bold text-slate-900">3. Work location</h2>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              <LocationSelect defaults={initial || {}} errors={errors} required />
            </div>
          </section>

          <section className="panel space-y-4 p-6">
            <h2 className="text-lg font-bold text-slate-900">4. Description</h2>
            <div>
              <label className="field-label" htmlFor="description">Work details * (20-1000 characters)</label>
              <textarea className="field resize-y" defaultValue={initial?.description} id="description" maxLength={1000} minLength={20} name="description" placeholder="Explain the work, tools needed, and anything the worker should know." required rows={5} />
              {err('description')}
            </div>
          </section>

          <button className="btn-primary w-full py-4" disabled={pending} type="submit">{pending ? 'Saving...' : editing ? 'Save changes' : 'Publish job'}</button>
        </form>
      </div>
    </main>
  );
}
