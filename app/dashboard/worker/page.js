// app/dashboard/worker/page.js
import { auth, signOut } from '../../../auth.js';
import { db } from '../../../lib/db.js';
import Link from 'next/link';
import { redirect } from 'next/navigation';

export default async function WorkerDashboard() {
  const session = await auth();

  // Fetch worker profile
  const workerProfile = await db.workerProfile.findUnique({
    where: { userId: session.user.id },
  });

  // If no profile, redirect to setup
  if (!workerProfile) {
    redirect('/dashboard/worker/profile');
  }

  // Fetch available jobs matching worker's location and skills
  const availableJobs = await db.job.findMany({
    where: {
      status: 'OPEN',
      province: workerProfile.province,
      district: workerProfile.district,
    },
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
    take: 20,
  });

  // Fetch worker's applications
  const myApplications = await db.application.findMany({
    where: {
      workerId: workerProfile.id,
    },
    include: {
      job: {
        include: {
          client: {
            include: {
              clientProfile: true,
            },
          },
        },
      },
    },
    orderBy: { appliedAt: 'desc' },
    take: 10,
  });

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Header */}
      <div className="bg-emerald-900 text-white py-6 px-8">
        <div className="max-w-7xl mx-auto flex justify-between items-center">
          <div>
            <h1 className="text-2xl font-bold">Worker Dashboard</h1>
            <p className="text-emerald-200 text-sm">Welcome back, {workerProfile.fullName}</p>
          </div>
          <form action={async () => {
            'use server';
            await signOut({ redirectTo: '/login' });
          }}>
            <button className="bg-white/10 hover:bg-white/20 px-4 py-2 rounded-lg text-sm font-semibold transition">
              Log Out
            </button>
          </form>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 py-8">
        {/* Status Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200">
            <p className="text-slate-500 text-xs font-bold uppercase tracking-wider mb-1">Profile Status</p>
            <div className="flex items-center gap-2">
              {workerProfile.isVerified ? (
                <>
                  <span className="w-3 h-3 bg-emerald-500 rounded-full"></span>
                  <span className="text-lg font-bold text-emerald-600">Verified</span>
                </>
              ) : (
                <>
                  <span className="w-3 h-3 bg-amber-500 rounded-full animate-pulse"></span>
                  <span className="text-lg font-bold text-amber-600">Pending</span>
                </>
              )}
            </div>
          </div>
          <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200">
            <p className="text-slate-500 text-xs font-bold uppercase tracking-wider mb-1">Available Jobs</p>
            <p className="text-3xl font-bold text-slate-800">{availableJobs.length}</p>
          </div>
          <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200">
            <p className="text-slate-500 text-xs font-bold uppercase tracking-wider mb-1">My Applications</p>
            <p className="text-3xl font-bold text-slate-800">{myApplications.length}</p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Available Jobs */}
          <div>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-bold text-slate-800">Available Jobs in {workerProfile.district}</h2>
              <Link href="/jobs" className="text-sm text-emerald-600 font-semibold hover:underline">View All &rarr;</Link>
            </div>
            <div className="space-y-4">
              {availableJobs.length === 0 ? (
                <div className="bg-white p-8 rounded-xl border border-slate-200 text-center">
                  <p className="text-slate-500">No jobs available in your area right now.</p>
                </div>
              ) : (
                availableJobs.map((job) => (
                  <div key={job.id} className="bg-white p-5 rounded-xl border border-slate-200 hover:shadow-md transition">
                    <div className="flex items-start justify-between mb-3">
                      <span className="text-xs font-bold text-emerald-600 bg-emerald-50 px-2 py-1 rounded uppercase">
                        {job.category}
                      </span>
                      <span className="text-lg font-bold text-slate-800">Rs. {job.budget.toString()}</span>
                    </div>
                    <h3 className="font-bold text-slate-800 mb-2">{job.title}</h3>
                    <div className="flex items-center gap-2 text-sm text-slate-500 mb-3">
                      <span>{job.tehsil}, {job.district}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-xs text-slate-500">{job._count.applications} applicants</span>
                      <Link 
                        href={`/jobs/${job.id}`}
                        className="text-sm font-semibold text-emerald-600 hover:text-emerald-700"
                      >
                        View Details →
                      </Link>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* My Applications */}
          <div>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-bold text-slate-800">My Applications</h2>
            </div>
            <div className="space-y-4">
              {myApplications.length === 0 ? (
                <div className="bg-white p-8 rounded-xl border border-slate-200 text-center">
                  <p className="text-slate-500">You haven&apos;t applied to any jobs yet.</p>
                  <Link href="/jobs" className="inline-block mt-4 bg-emerald-600 text-white font-semibold px-4 py-2 rounded-lg hover:bg-emerald-700 transition">
                    Browse Jobs
                  </Link>
                </div>
              ) : (
                myApplications.map((application) => (
                  <div key={application.id} className="bg-white p-5 rounded-xl border border-slate-200 hover:shadow-md transition">
                    <div className="flex items-start justify-between mb-3">
                      <span className={`text-xs font-bold px-2 py-1 rounded uppercase ${
                        application.status === 'ACCEPTED' ? 'bg-emerald-100 text-emerald-700' :
                        application.status === 'REJECTED' ? 'bg-red-100 text-red-700' :
                        'bg-amber-100 text-amber-700'
                      }`}>
                        {application.status}
                      </span>
                      <span className="text-xs text-slate-500">
                        {new Date(application.appliedAt).toLocaleDateString()}
                      </span>
                    </div>
                    <h3 className="font-bold text-slate-800 mb-2">{application.job.title}</h3>
                    <div className="flex items-center gap-2 text-sm text-slate-500 mb-3">
                      <span>{application.job.client.clientProfile?.fullName || 'Client'}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-bold text-emerald-600">Rs. {application.job.budget.toString()}</span>
                      <Link 
                        href={`/jobs/${application.job.id}`}
                        className="text-sm font-semibold text-slate-600 hover:text-slate-700"
                      >
                        View Job →
                      </Link>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
