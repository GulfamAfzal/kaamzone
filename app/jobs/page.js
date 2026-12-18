// app/jobs/page.js - Public Job Browsing Page
import { db } from '@/lib/db.js';
import Link from 'next/link';
import { withTimeout } from '@/lib/async.js';

export default async function JobsPage({ searchParams }) {
  const { category, province, district } = await searchParams;

  // Build filter conditions
  const where = {
    status: 'OPEN',
    ...(category && { category }),
    ...(province && { province }),
    ...(district && { district }),
  };

  // Fetch jobs with client information
  let jobs = [];
  let loadError = false;
  try {
    jobs = await withTimeout(db.job.findMany({
    where,
    include: {
      client: {
        include: {
          clientProfile: true,
        },
      },
      _count: {
        select: { applications: true },
      },
    },
    orderBy: { createdAt: 'desc' },
    take: 50,
    }), 2500);
  } catch {
    loadError = true;
  }

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Header */}
      <div className="bg-emerald-900 text-white py-12 px-4">
        <div className="max-w-7xl mx-auto">
          <h1 className="text-4xl font-bold mb-2">Browse Available Jobs</h1>
          <p className="text-emerald-200">Find work opportunities in your area</p>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white border-b border-slate-200 sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 py-4">
          <div className="flex flex-wrap gap-4 items-center">
            <Link 
              href="/jobs" 
              className={`px-4 py-2 rounded-lg text-sm font-medium transition ${!category && !province && !district ? 'bg-emerald-600 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'}`}
            >
              All Jobs
            </Link>
            <div className="h-6 w-px bg-slate-300"></div>
            <Link 
              href="/jobs?category=Construction" 
              className={`px-4 py-2 rounded-lg text-sm font-medium transition ${category === 'Construction' ? 'bg-emerald-600 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'}`}
            >
              Construction
            </Link>
            <Link 
              href="/jobs?category=Electrical" 
              className={`px-4 py-2 rounded-lg text-sm font-medium transition ${category === 'Electrical' ? 'bg-emerald-600 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'}`}
            >
              Electrical
            </Link>
            <Link 
              href="/jobs?category=Plumbing" 
              className={`px-4 py-2 rounded-lg text-sm font-medium transition ${category === 'Plumbing' ? 'bg-emerald-600 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'}`}
            >
              Plumbing
            </Link>
            <Link 
              href="/jobs?category=Cleaning" 
              className={`px-4 py-2 rounded-lg text-sm font-medium transition ${category === 'Cleaning' ? 'bg-emerald-600 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'}`}
            >
              Cleaning
            </Link>
            <Link 
              href="/jobs?category=Driving" 
              className={`px-4 py-2 rounded-lg text-sm font-medium transition ${category === 'Driving' ? 'bg-emerald-600 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'}`}
            >
              Driving
            </Link>
          </div>
        </div>
      </div>

      {/* Job Listings */}
      <div className="max-w-7xl mx-auto px-4 py-8">
        {loadError ? (
          <div className="panel mx-auto max-w-xl p-10 text-center"><h2 className="text-2xl font-bold text-slate-900">Jobs are temporarily unavailable</h2><p className="mt-3 text-slate-500">The database service could not be reached. Please try again shortly.</p></div>
        ) : jobs.length === 0 ? (
          <div className="text-center py-16">
            <h2 className="text-2xl font-bold text-slate-800 mb-2">No Jobs Found</h2>
            <p className="text-slate-500 mb-6">There are currently no jobs matching your criteria.</p>
            <Link href="/jobs" className="inline-block bg-emerald-600 text-white font-semibold px-6 py-3 rounded-lg hover:bg-emerald-700 transition">
              View All Jobs
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {jobs.map((job) => (
              <div key={job.id} className="bg-white rounded-xl shadow-sm border border-slate-200 hover:shadow-md transition p-6">
                <div className="flex items-start justify-between mb-4">
                  <span className="text-xs font-bold text-emerald-600 bg-emerald-50 px-2 py-1 rounded uppercase tracking-wider">
                    {job.category}
                  </span>
                  <span className="text-xs font-medium text-slate-500">
                    {new Date(job.createdAt).toLocaleDateString()}
                  </span>
                </div>
                
                <h3 className="text-lg font-bold text-slate-800 mb-2 line-clamp-2">{job.title}</h3>
                
                <div className="flex items-center gap-2 text-sm text-slate-500 mb-3">
                  <span>{job.tehsil}, {job.district}</span>
                </div>
                
                <div className="flex items-center justify-between mb-4">
                  <div className="text-lg font-bold text-emerald-600">
                    Rs. {job.budget.toString()}
                  </div>
                  <div className="text-xs font-medium text-slate-500">
                    {job._count.applications} applicants
                  </div>
                </div>
                
                <div className="flex items-center gap-2 text-xs text-slate-500 mb-4">
                  <span className={`px-2 py-1 rounded font-medium ${
                    job.urgency === 'Urgent' ? 'bg-red-100 text-red-700' : 'bg-slate-100 text-slate-600'
                  }`}>
                    {job.urgency}
                  </span>
                  <span className="px-2 py-1 rounded bg-slate-100 text-slate-600">
                    {job.status}
                  </span>
                </div>
                
                <Link 
                  href={`/jobs/${job.id}`}
                  className="block w-full text-center bg-emerald-600 text-white font-semibold py-2 rounded-lg hover:bg-emerald-700 transition"
                >
                  View Details
                </Link>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
