'use server';
import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { auth } from '@/auth.js';
import { db } from '@/lib/db.js';
import { text } from '@/lib/forms.js';

async function requireAdmin() {
  const session = await auth();
  return session?.user?.role === 'ADMIN' ? session : null;
}

// BE-11: answers with a message instead of failing silently
export async function setAccountStatus(prevState, formData) {
  const session = await requireAdmin();
  if (!session) return { error: 'Only administrators can do this.' };
  const id = z.string().uuid().safeParse(text(formData, 'userId'));
  if (!id.success) return { error: 'Invalid account.' };
  if (id.data === session.user.id) return { error: 'You cannot change your own account status.' };
  const active = text(formData, 'active') === 'true';
  await db.user.update({ where: { id: id.data }, data: { isActive: active } });
  revalidatePath('/admin');
  return { success: active ? 'Account reactivated.' : 'Account suspended. The user is signed out on their next request.' };
}

const VerifySchema = z.object({
  kind: z.enum(['worker', 'client']),
  profileId: z.string().min(1),
  decision: z.enum(['approve', 'reject']),
  reason: z.string().trim().max(300).optional(),
});

// MF-02: approve or reject a worker or employer identity
export async function reviewVerification(prevState, formData) {
  const session = await requireAdmin();
  if (!session) return { error: 'Only administrators can do this.' };
  const parsed = VerifySchema.safeParse({
    kind: text(formData, 'kind'), profileId: text(formData, 'profileId'),
    decision: text(formData, 'decision'), reason: text(formData, 'reason') || undefined,
  });
  if (!parsed.success) return { error: 'Invalid request.' };
  const { kind, profileId, decision, reason } = parsed.data;
  if (decision === 'reject' && (!reason || reason.length < 5)) return { error: 'Write a short reason (at least 5 characters) so the user knows what to fix.' };

  const data = decision === 'approve' ? { isVerified: true, rejectionReason: null } : { isVerified: false, rejectionReason: reason };
  try {
    if (kind === 'worker') await db.workerProfile.update({ where: { id: profileId }, data });
    else await db.clientProfile.update({ where: { id: profileId }, data });
  } catch {
    return { error: 'Profile not found.' };
  }
  revalidatePath('/admin');
  revalidatePath('/admin/verifications');
  revalidatePath('/workers');
  return { success: decision === 'approve' ? 'Identity approved.' : 'Verification rejected and the reason was sent to the user.' };
}
