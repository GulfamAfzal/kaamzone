"use server";

import { auth } from '../../auth.js';
import { db } from '../db.js';
import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { text } from '../forms.js';

const ApplicationSchema = z.object({
  jobId: z.string().uuid("Invalid job ID"),
  message: z.string().trim().min(10, "Message must be at least 10 characters").max(500, "Message too long"),
});

export async function applyForJob(prevState, formData) {
  const session = await auth();

  if (!session || !session.user?.id) return { error: "You must be logged in to apply for jobs." };
  if (session.user.role !== 'WORKER') return { error: "Only worker accounts can apply for jobs." };

  const workerProfile = await db.workerProfile.findUnique({ where: { userId: session.user.id } });
  if (!workerProfile) return { error: "Please complete your worker profile before applying." };

  const validatedFields = ApplicationSchema.safeParse({ jobId: text(formData, "jobId"), message: text(formData, "message") });
  if (!validatedFields.success) {
    const errors = validatedFields.error.flatten().fieldErrors;
    return { error: Object.values(errors).flat()[0] || "Invalid input data." };
  }

  try {
    const job = await db.job.findUnique({ where: { id: validatedFields.data.jobId } });
    if (!job) return { error: "Job not found." };
    if (job.status !== 'OPEN') return { error: "This job is no longer accepting applications." };

    const existingApplication = await db.application.findUnique({
      where: { jobId_workerId: { jobId: validatedFields.data.jobId, workerId: workerProfile.id } },
    });
    if (existingApplication) {
      return { error: existingApplication.status === 'WITHDRAWN' ? "You withdrew your application for this job earlier." : "You have already applied to this job." };
    }

    await db.application.create({
      data: { jobId: validatedFields.data.jobId, workerId: workerProfile.id, message: validatedFields.data.message, status: 'PENDING' },
    });

    revalidatePath('/dashboard/worker');
    revalidatePath(`/jobs/${validatedFields.data.jobId}`);
    return { success: "Application submitted successfully!" };
  } catch (error) {
    if (error?.code === 'P2002') return { error: "You have already applied to this job." };
    console.error("Application error:", error?.code);
    return { error: "Failed to submit application. Please try again." };
  }
}

const EMPLOYER_STATUSES = ['PENDING', 'REVIEWING', 'SHORTLISTED', 'INTERVIEW', 'ACCEPTED', 'REJECTED'];

// MF-01: the job owner moves an applicant through the stages.
// MF-10: accepting a worker starts the job (status IN_PROGRESS).
export async function updateApplicationStatus(prevState, formData) {
  const session = await auth();
  if (!session?.user?.id) return { error: "Unauthorized access." };

  const applicationId = z.string().uuid().safeParse(text(formData, "applicationId"));
  const newStatus = text(formData, "status");
  if (!applicationId.success) return { error: "Invalid request." };
  if (!EMPLOYER_STATUSES.includes(newStatus)) return { error: "Invalid application status." };

  try {
    const application = await db.application.findUnique({ where: { id: applicationId.data }, include: { job: true } });
    if (!application) return { error: "Application not found." };
    if (application.job.clientId !== session.user.id) return { error: "You don't have permission to update this application." };
    if (application.status === 'WITHDRAWN') return { error: "The worker withdrew this application." };
    if (['COMPLETED', 'CANCELLED'].includes(application.job.status)) return { error: "This job is closed, so applications can no longer change." };

    await db.$transaction(async (tx) => {
      await tx.application.update({ where: { id: application.id }, data: { status: newStatus } });
      if (newStatus === 'ACCEPTED' && application.job.status === 'OPEN') {
        await tx.job.update({ where: { id: application.jobId }, data: { status: 'IN_PROGRESS' } });
      }
    });

    revalidatePath('/dashboard/client');
    revalidatePath(`/dashboard/client/jobs/${application.jobId}`);
    revalidatePath(`/jobs/${application.jobId}`);
    return { success: newStatus === 'ACCEPTED' ? "Worker accepted. The job is now in progress and you can see their phone number." : "Application status updated." };
  } catch (error) {
    console.error("Status update error:", error?.code);
    return { error: "Failed to update status. Please try again." };
  }
}

// MF-16: a worker can withdraw an application that has not been decided yet.
export async function withdrawApplication(prevState, formData) {
  const session = await auth();
  if (session?.user?.role !== 'WORKER') return { error: "Only workers can withdraw applications." };
  const applicationId = z.string().uuid().safeParse(text(formData, "applicationId"));
  if (!applicationId.success) return { error: "Invalid request." };

  const application = await db.application.findUnique({ where: { id: applicationId.data }, include: { worker: { select: { userId: true } } } });
  if (!application || application.worker.userId !== session.user.id) return { error: "Application not found." };
  if (!['PENDING', 'REVIEWING', 'SHORTLISTED', 'INTERVIEW'].includes(application.status)) return { error: "This application can no longer be withdrawn." };

  await db.application.update({ where: { id: application.id }, data: { status: 'WITHDRAWN' } });
  revalidatePath('/dashboard/worker');
  revalidatePath(`/jobs/${application.jobId}`);
  return { success: "Application withdrawn." };
}
