// app/dashboard/worker/profile/page.js
'use client';

import { useState, useActionState, useRef, useEffect } from 'react';
import { useFormStatus } from 'react-dom';
import { updateWorkerProfile } from '../../../../lib/actions/worker-actions.js';
import Link from 'next/link';
import PAKISTAN_DATA from '../../../../lib/data/pakistan-geography.json';

const SKILLS = ["Electrician", "Plumber", "Mason", "Carpenter", "Painter", "AC Technician", "Welder", "Domestic Helper", "Driver", "Gardener", "Cook", "Security Guard", "General Labor"];
const PAYMENT_TYPES = ["JazzCash", "EasyPaisa", "UPaisa", "Bank"];

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending} className="w-full bg-emerald-600 text-white font-bold py-4 mt-8 rounded-xl hover:bg-emerald-700 transition disabled:opacity-50 disabled:cursor-not-allowed">
      {pending ? 'Uploading Documents...' : 'Submit Profile for Verification'}
    </button>
  );
}

export default function WorkerProfilePage() {
  const [province, setProvince] = useState('');
  const [district, setDistrict] = useState('');
  const [state, dispatch] = useActionState(updateWorkerProfile, undefined);
  const [selectedSkills, setSelectedSkills] = useState([]);

  const handleSkillToggle = (skill) => {
    setSelectedSkills(prev => 
      prev.includes(skill) 
        ? prev.filter(s => s !== skill)
        : [...prev, skill]
    );
  };

  return (
    <div className="min-h-screen bg-slate-50 p-4 md:p-8">
      <div className="max-w-3xl mx-auto bg-white rounded-2xl shadow-lg p-8 border-t-4 border-emerald-500">
        <div className="flex justify-between items-center mb-8">
          <div>
            <h1 className="text-3xl font-bold text-slate-800">Setup Your Worker Profile</h1>
            <p className="text-slate-500 text-sm mt-1">Complete your profile to start applying for jobs</p>
          </div>
          <Link href="/dashboard/worker" className="text-sm text-emerald-600 font-semibold hover:underline">&larr; Back to Dashboard</Link>
        </div>

        {state?.error && <div className="bg-red-50 border border-red-200 text-red-600 p-4 rounded-xl mb-6 font-semibold">{state.error}</div>}
        {state?.success && <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 p-4 rounded-xl mb-6 font-semibold">{state.success}</div>}

        <form action={dispatch} className="space-y-6">
          {/* Section 1: Personal Information */}
          <div className="space-y-4">
            <h2 className="text-lg font-bold text-slate-800 border-b border-slate-200 pb-2">Personal Information</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-1">Full Name *</label>
                <input type="text" name="fullName" placeholder="Enter your full name" required className="w-full border border-slate-300 p-3 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none" />
              </div>
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-1">CNIC Number *</label>
                <input type="text" name="cnicNumber" placeholder="13-digit CNIC without dashes" maxLength="13" required className="w-full border border-slate-300 p-3 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none" />
              </div>
            </div>
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1">Phone Number *</label>
              <input type="text" name="phoneNumber" placeholder="03XXXXXXXXX" required className="w-full border border-slate-300 p-3 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none" />
            </div>
          </div>

          {/* Section 2: Location */}
          <div className="space-y-4">
            <h2 className="text-lg font-bold text-slate-800 border-b border-slate-200 pb-2">Location</h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-1">Province *</label>
                <select 
                  name="province" 
                  required
                  onChange={(e) => {setProvince(e.target.value); setDistrict('');}}
                  className="w-full border border-slate-300 p-3 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none"
                >
                  <option value="">Select Province</option>
                  {Object.keys(PAKISTAN_DATA).map(p => <option key={p} value={p}>{p}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-1">District *</label>
                <select 
                  name="district" 
                  required
                  disabled={!province}
                  onChange={(e) => setDistrict(e.target.value)}
                  className="w-full border border-slate-300 p-3 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <option value="">Select District</option>
                  {province && Object.keys(PAKISTAN_DATA[province]).map(d => <option key={d} value={d}>{d}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-1">Tehsil *</label>
                <select 
                  name="tehsil" 
                  required
                  disabled={!district}
                  className="w-full border border-slate-300 p-3 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <option value="">Select Tehsil</option>
                  {district && PAKISTAN_DATA[province][district].map(t => <option key={t} value={t}>{t}</option>)}
                </select>
              </div>
            </div>
          </div>

          {/* Section 3: Skills */}
          <div className="space-y-4">
            <h2 className="text-lg font-bold text-slate-800 border-b border-slate-200 pb-2">Skills (Select at least one) *</h2>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              {SKILLS.map(skill => (
                <label key={skill} className="flex items-center space-x-2 text-sm bg-slate-50 p-3 rounded-lg border border-slate-200 hover:border-emerald-300 cursor-pointer transition">
                  <input 
                    type="checkbox" 
                    name="skills" 
                    value={skill} 
                    checked={selectedSkills.includes(skill)}
                    onChange={() => handleSkillToggle(skill)}
                    className="w-4 h-4 text-emerald-600 rounded focus:ring-emerald-500"
                  />
                  <span>{skill}</span>
                </label>
              ))}
            </div>
            <input type="hidden" name="skills" value={selectedSkills.join(',')} />
          </div>

          {/* Section 4: Financial Information */}
          <div className="space-y-4">
            <h2 className="text-lg font-bold text-slate-800 border-b border-slate-200 pb-2">Payment Information</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-1">Payment Type *</label>
                <select name="paymentType" required className="w-full border border-slate-300 p-3 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none">
                  <option value="">Select Payment Type</option>
                  {PAYMENT_TYPES.map(type => <option key={type} value={type}>{type}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-1">Account Number *</label>
                <input type="text" name="accountNumber" placeholder="Enter account number" required className="w-full border border-slate-300 p-3 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none" />
              </div>
            </div>
          </div>

          {/* Section 5: Bio */}
          <div className="space-y-4">
            <h2 className="text-lg font-bold text-slate-800 border-b border-slate-200 pb-2">About You</h2>
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1">Bio *</label>
              <textarea 
                name="bio" 
                rows="4" 
                placeholder="Describe your experience, work history, and what makes you a good worker..."
                required
                minLength="20"
                className="w-full border border-slate-300 p-3 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none resize-none"
              ></textarea>
            </div>
          </div>

          {/* Section 6: CNIC Upload */}
          <div className="space-y-4">
            <h2 className="text-lg font-bold text-slate-800 border-b border-slate-200 pb-2">CNIC Verification</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-6 bg-slate-50 border-2 border-dashed border-slate-300 rounded-xl">
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-2">CNIC Front *</label>
                <input type="file" name="cnicFront" accept="image/*" required className="w-full text-sm text-slate-500 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-semibold file:bg-emerald-50 file:text-emerald-700 hover:file:bg-emerald-100" />
              </div>
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-2">CNIC Back *</label>
                <input type="file" name="cnicBack" accept="image/*" required className="w-full text-sm text-slate-500 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-semibold file:bg-emerald-50 file:text-emerald-700 hover:file:bg-emerald-100" />
              </div>
            </div>
            <p className="text-xs text-slate-500">Upload clear images of your CNIC (front and back). This will be verified by our team.</p>
          </div>

          <SubmitButton />
        </form>
      </div>
    </div>
  );
}