'use server';
import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { auth } from '@/auth.js';
import { db } from '@/lib/db.js';
import { text } from '@/lib/forms.js';

const ReviewSchema = z.object({
  applicationId: z.string().uuid(),
  rating: z.coerce.number().int().min(1, 'Choose 1 to 5 stars.').max(5, 'Choose 1 to 5 stars.'),
  comment: z.string().trim().max(500, 'Comment must be 500 characters or less.').optional(),
});

// MF-17: after a job is completed, the employer and the hired worker can rate each other once.
export async function submitReview(prevState, formData) {
  const session = await auth();
  if (!session?.user?.id) return { error: 'Please sign in again.' };
  const parsed = ReviewSchema.safeParse({
    applicationId: text(formData, 'applicationId'),
    rating: text(formData, 'rating'),
    comment: text(formData, 'comment') || undefined,
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message || 'Invalid review.' };

  const application = await db.application.findUnique({
    where: { id: parsed.data.applicationId },
    include: { job: { select: { id: true, clientId: true, status: true } }, worker: { select: { id: true, userId: true } } },
  });
  if (!application || application.status !== 'ACCEPTED') return { error: 'You can only review a hired worker or employer.' };
  if (application.job.status !== 'COMPLETED') return { error: 'Reviews open after the job is marked completed.' };

  let targetId;
  if (session.user.id === application.job.clientId) targetId = application.worker.userId;
  else if (session.user.id === application.worker.userId) targetId = application.job.clientId;
  else return { error: 'You were not part of this job.' };

  try {
    await db.review.create({ data: { jobId: application.job.id, reviewerId: session.user.id, targetId, rating: parsed.data.rating, comment: parsed.data.comment } });
  } catch (error) {
    if (error?.code === 'P2002') return { error: 'You already reviewed this job.' };
    return { error: 'Review could not be saved. Please try again.' };
  }
  revalidatePath(`/dashboard/client/jobs/${application.job.id}`);
  revalidatePath('/dashboard/worker');
  revalidatePath(`/workers/${application.worker.id}`);
  revalidatePath(`/jobs/${application.job.id}`);
  return { success: 'Thank you. Your review is saved.' };
}
