// app/workers/page.js - Public Worker Search Page
import { db } from '@/lib/db.js';
import Link from 'next/link';
import { withTimeout } from '@/lib/async.js';

export default async function WorkersPage({ searchParams }) {
  const { skill, province, district } = await searchParams;

  // Build filter conditions
  const where = {
    isVerified: true,
    ...(skill && { skills: { array_contains: skill } }),
    ...(province && { province }),
    ...(district && { district }),
  };

  // Fetch workers with their profiles
  let workers = [];
  let loadError = false;
  try {
    workers = await withTimeout(db.workerProfile.findMany({
    where,
    include: {
      user: {
        select: {
          email: true,
        },
      },
    },
    orderBy: { fullName: 'asc' },
    take: 50,
    }), 2500);
  } catch {
    loadError = true;
  }

  const SKILLS = ["Electrician", "Plumber", "Mason", "Carpenter", "Painter", "AC Technician", "Welder", "Domestic Helper", "Driver", "Gardener", "Cook", "Security Guard", "General Labor"];

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Header */}
      <div className="bg-emerald-900 text-white py-12 px-4">
        <div className="max-w-7xl mx-auto">
          <h1 className="text-4xl font-bold mb-2">Find Verified Workers</h1>
          <p className="text-emerald-200">Connect with CNIC-verified professionals in your area</p>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white border-b border-slate-200 sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 py-4">
          <div className="flex flex-wrap gap-4 items-center">
            <Link 
              href="/workers" 
              className={`px-4 py-2 rounded-lg text-sm font-medium transition ${!skill && !province && !district ? 'bg-emerald-600 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'}`}
            >
              All Workers
            </Link>
            <div className="h-6 w-px bg-slate-300"></div>
            {SKILLS.map((s) => (
              <Link 
                key={s}
                href={`/workers?skill=${s}`} 
                className={`px-4 py-2 rounded-lg text-sm font-medium transition ${skill === s ? 'bg-emerald-600 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'}`}
              >
                {s}
              </Link>
            ))}
          </div>
        </div>
      </div>

      {/* Worker Listings */}
      <div className="max-w-7xl mx-auto px-4 py-8">
        {loadError ? (
          <div className="panel mx-auto max-w-xl p-10 text-center"><h2 className="text-2xl font-bold text-slate-900">Workers are temporarily unavailable</h2><p className="mt-3 text-slate-500">The database service could not be reached. Please try again shortly.</p></div>
        ) : workers.length === 0 ? (
          <div className="text-center py-16">
            <h2 className="text-2xl font-bold text-slate-800 mb-2">No Workers Found</h2>
            <p className="text-slate-500 mb-6">There are currently no verified workers matching your criteria.</p>
            <Link href="/workers" className="inline-block bg-emerald-600 text-white font-semibold px-6 py-3 rounded-lg hover:bg-emerald-700 transition">
              View All Workers
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {workers.map((worker) => (
              <div key={worker.id} className="bg-white rounded-xl shadow-sm border border-slate-200 hover:shadow-md transition p-6">
                <div className="flex items-start justify-between mb-4">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 bg-emerald-100 rounded-full flex items-center justify-center text-emerald-600 font-bold text-lg">
                      {worker.fullName.charAt(0)}
                    </div>
                    <div>
                      <h3 className="font-bold text-slate-800">{worker.fullName}</h3>
                      <div className="flex items-center gap-1 text-xs text-emerald-600">
                        <span className="w-2 h-2 bg-emerald-500 rounded-full"></span>
                        Verified
                      </div>
                    </div>
                  </div>
                </div>
                
                <div className="flex flex-wrap gap-2 mb-4">
                  {Array.isArray(worker.skills) && worker.skills.slice(0, 3).map((skill) => (
                    <span key={skill} className="text-xs font-medium text-slate-600 bg-slate-100 px-2 py-1 rounded">
                      {skill}
                    </span>
                  ))}
                  {worker.skills.length > 3 && (
                    <span className="text-xs font-medium text-slate-500">+{worker.skills.length - 3} more</span>
                  )}
                </div>
                
                <div className="flex items-center gap-2 text-sm text-slate-500 mb-4">
                  <span>{worker.tehsil}, {worker.district}</span>
                </div>
                
                {worker.bio && (
                  <p className="text-sm text-slate-600 mb-4 line-clamp-2">
                    {worker.bio}
                  </p>
                )}
                
                <div className="flex items-center justify-between">
                  <div className="text-xs font-medium text-slate-500">
                    {worker.paymentType}
                  </div>
                  <Link 
                    href={`/workers/${worker.id}`}
                    className="text-sm font-semibold text-emerald-600 hover:text-emerald-700"
                  >
                    View Profile →
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
