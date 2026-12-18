export const pkr = (value) => `PKR ${Number(value || 0).toLocaleString('en-PK')}`;

export const formatDate = (value) => value ? new Intl.DateTimeFormat('en-PK', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }).format(new Date(value)) : '';

// BE-08: shift details now come from real columns; older jobs keep them in the description.
export function shiftDetails(job) {
  const items = [];
  if (job.startDate) items.push(['Start date', formatDate(job.startDate)]);
  if (job.startTime) items.push(['Start time', job.startTime]);
  if (job.workHours) items.push(['Hours per day', `${job.workHours}`]);
  if (job.totalDays) items.push(['Days', `${job.totalDays}`]);
  if (job.salaryPerDay) items.push(['Daily salary', pkr(job.salaryPerDay)]);
  return items;
}

export const statusLabel = (status) => String(status || '').replace('_', ' ').toLowerCase().replace(/^\w/, (c) => c.toUpperCase());
