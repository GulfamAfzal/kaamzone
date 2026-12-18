import 'server-only';
import { redirect } from 'next/navigation';
import { auth } from '@/auth.js';

// Use at the top of protected pages. Sends the user to sign in when there is no
// valid session (for example after a suspension, BE-01) or the role is not allowed.
export async function requireUser(roles) {
  const session = await auth();
  if (!session?.user?.id) redirect('/login');
  if (roles && !roles.includes(session.user.role)) redirect('/dashboard');
  return session;
}
