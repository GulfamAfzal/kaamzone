'use server';
import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { auth } from '@/auth.js';
import { db } from '@/lib/db.js';

export async function toggleSavedJob(jobId) {
  const session = await auth();
  if (!session?.user?.id) return { error: 'Sign in to save jobs.' };
  if (session.user.role !== 'WORKER') return { error: 'Only worker accounts can save jobs.' }; // FE-14
  const parsed = z.string().uuid().safeParse(jobId);
  if (!parsed.success) return { error: 'Invalid job.' };
  const job = await db.job.findUnique({ where: { id: parsed.data }, select: { id: true } });
  if (!job) return { error: 'Job not found.' };
  const where = { userId_jobId: { userId: session.user.id, jobId: parsed.data } };
  const existing = await db.savedJob.findUnique({ where });
  if (existing) await db.savedJob.delete({ where });
  else await db.savedJob.create({ data: { userId: session.user.id, jobId: parsed.data } });
  revalidatePath(`/jobs/${parsed.data}`);
  revalidatePath('/dashboard/saved');
  return { saved: !existing };
}
