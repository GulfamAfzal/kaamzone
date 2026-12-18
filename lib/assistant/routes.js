export const ASSISTANT_ROUTES = {
  home: { path: '/', label: 'Marketplace home', roles: ['GUEST', 'WORKER', 'JOB_PROVIDER', 'ADMIN'] },
  jobs: { path: '/jobs', label: 'Browse jobs', roles: ['GUEST', 'WORKER', 'JOB_PROVIDER', 'ADMIN'] },
  workers: { path: '/workers', label: 'Find workers', roles: ['GUEST', 'WORKER', 'JOB_PROVIDER', 'ADMIN'] },
  faq: { path: '/faq', label: 'Help centre', roles: ['GUEST', 'WORKER', 'JOB_PROVIDER', 'ADMIN'] },
  contact: { path: '/contact', label: 'Contact support', roles: ['GUEST', 'WORKER', 'JOB_PROVIDER', 'ADMIN'] },
  login: { path: '/login', label: 'Sign in', roles: ['GUEST'] },
  dashboard: { path: '/dashboard', label: 'Open dashboard', roles: ['WORKER', 'JOB_PROVIDER', 'ADMIN'] },
  worker_profile: { path: '/dashboard/worker/profile', label: 'Open worker profile', roles: ['WORKER'] },
  saved_jobs: { path: '/dashboard/saved', label: 'Open saved jobs', roles: ['WORKER'] },
  post_job: { path: '/dashboard/client/post-job', label: 'Open job form', roles: ['JOB_PROVIDER'] },
  manage_jobs: { path: '/dashboard/client/jobs', label: 'Manage jobs', roles: ['JOB_PROVIDER'] },
  admin: { path: '/admin', label: 'Open admin panel', roles: ['ADMIN'] },
};

export function getAssistantRoute(routeKey, role = 'GUEST') {
  const route = ASSISTANT_ROUTES[routeKey];
  if (!route || !route.roles.includes(role)) return null;
  return route;
}
