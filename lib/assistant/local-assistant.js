const replies = [
  {
    matches: ['post a job', 'post job', 'new job', 'job post', 'kaam post', 'job lagani', 'job dalni'],
    roles: ['JOB_PROVIDER'],
    message: 'You can post a job from your client dashboard.',
    steps: ['Open the job form.', 'Add the title, category, location, budget, and description.', 'Review the details and publish the job.'],
    routeKey: 'post_job',
  },
  {
    matches: ['post a job', 'post job', 'new job', 'job post', 'kaam post', 'job lagani', 'job dalni'],
    roles: ['GUEST', 'WORKER'],
    message: 'Only an employer account can post a job. Sign in or register as an employer to continue.',
    steps: ['Sign in with an employer account.', 'Complete the client profile.', 'Open “Post New Requirement” from the dashboard.'],
    routeKey: 'login',
  },
  {
    matches: ['apply', 'application', 'project', 'job chahiye', 'kaam chahiye'],
    roles: ['WORKER'],
    message: 'To apply, open an available job and submit your cover note.',
    steps: ['Complete your worker profile.', 'Browse open jobs.', 'Open a job and select Apply.'],
    routeKey: 'jobs',
  },
  {
    matches: ['apply', 'application', 'project', 'job chahiye', 'kaam chahiye'],
    roles: ['GUEST', 'JOB_PROVIDER'],
    message: 'Job applications are available to worker accounts.',
    steps: ['Sign in or register as a worker.', 'Complete your worker profile.', 'Choose an open job and apply.'],
    routeKey: 'login',
  },
  {
    matches: ['profile', 'meri profile', 'my account'],
    roles: ['WORKER'],
    message: 'I can take you to your worker profile.',
    steps: [],
    routeKey: 'worker_profile',
  },
  {
    matches: ['profile', 'meri profile', 'my account'],
    roles: ['JOB_PROVIDER', 'ADMIN'],
    message: 'Your account information is available from your dashboard.',
    steps: [],
    routeKey: 'dashboard',
  },
  {
    matches: ['dashboard', 'command center'],
    roles: ['WORKER', 'JOB_PROVIDER', 'ADMIN'],
    message: 'Your KaamZone dashboard is ready.',
    steps: [],
    routeKey: 'dashboard',
  },
  {
    matches: ['saved', 'bookmark'],
    roles: ['WORKER'],
    message: 'You can review the jobs you saved.',
    steps: [],
    routeKey: 'saved_jobs',
  },
  {
    matches: ['worker', 'mazdoor', 'find someone', 'hire'],
    roles: ['GUEST', 'WORKER', 'JOB_PROVIDER', 'ADMIN'],
    message: 'Use the worker directory to find skilled people by location and skill.',
    steps: ['Open the worker directory.', 'Review available profiles.', 'Choose a suitable worker.'],
    routeKey: 'workers',
  },
  {
    matches: ['message', 'inbox', 'chat'],
    roles: ['GUEST', 'WORKER', 'JOB_PROVIDER', 'ADMIN'],
    message: 'Internal messaging is not available in KaamZone yet. You can contact support for help.',
    steps: [],
    routeKey: 'contact',
  },
  {
    matches: ['payment', 'pay', 'money', 'paisa', 'escrow'],
    roles: ['GUEST', 'WORKER', 'JOB_PROVIDER', 'ADMIN'],
    message: 'For your safety, never share a password, PIN, or one-time code. Only use a payment method shown in an agreed KaamZone job workflow.',
    steps: [],
    routeKey: 'faq',
  },
  {
    matches: ['job', 'jobs', 'work', 'kaam'],
    roles: ['GUEST', 'WORKER', 'JOB_PROVIDER', 'ADMIN'],
    message: 'You can browse open opportunities on the Jobs page.',
    steps: [],
    routeKey: 'jobs',
  },
  {
    matches: ['help', 'faq', 'support', 'madad'],
    roles: ['GUEST', 'WORKER', 'JOB_PROVIDER', 'ADMIN'],
    message: 'The KaamZone help centre covers accounts, profiles, jobs, applications, verification, and safety.',
    steps: [],
    routeKey: 'faq',
  },
];

export function getLocalAssistantReply(input, role = 'GUEST') {
  const query = input.trim().toLowerCase();
  const match = replies.find((reply) =>
    reply.roles.includes(role) && reply.matches.some((phrase) => query.includes(phrase))
  );

  return match || {
    message: 'I can help with jobs, applications, profiles, workers, payments, and navigation. Try asking “How do I apply for a job?”',
    steps: [],
    routeKey: 'faq',
  };
}
