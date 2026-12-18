import { redirect } from 'next/navigation';
import { requireUser } from '@/lib/session.js';

export default async function DashboardRouter() {
  const session = await requireUser();
  if (session.user.role === 'ADMIN') redirect('/admin');
  if (session.user.role === 'WORKER') redirect('/dashboard/worker');
  redirect('/dashboard/client');
}
