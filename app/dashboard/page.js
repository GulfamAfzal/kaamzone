import { auth } from '@/auth.js';
import { redirect } from 'next/navigation';

export default async function DashboardRouter() {
  const session = await auth();
  if (session.user.role === 'ADMIN') redirect('/admin');
  if (session.user.role === 'WORKER') redirect('/dashboard/worker');
  redirect('/dashboard/client');
}
