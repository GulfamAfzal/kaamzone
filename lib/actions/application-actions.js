// lib/actions/application-actions.js
"use server";

import { auth } from '../../auth.js';
import { db } from '../db.js';
import { revalidatePath } from 'next/cache';
import { z } from 'zod';

const ApplicationSchema = z.object({
  jobId: z.string().uuid("Invalid job ID"),
  message: z.string().min(10, "Message must be at least 10 characters").max(500, "Message too long"),
});

export async function applyForJob(prevState, formData) {
  const session = await auth();

  if (!session || !session.user?.id) {
    return { error: "You must be logged in to apply for jobs." };
  }
  if (session.user.role !== 'WORKER') return { error: "Only worker accounts can apply for jobs." };

  // Check if user has a worker profile
  const workerProfile = await db.workerProfile.findUnique({
    where: { userId: session.user.id },
  });

  if (!workerProfile) {
    return { error: "Please complete your worker profile before applying." };
  }

  const rawData = {
    jobId: formData.get("jobId"),
    message: formData.get("message"),
  };

  const validatedFields = ApplicationSchema.safeParse(rawData);

  if (!validatedFields.success) {
    const errors = validatedFields.error.flatten().fieldErrors;
    const firstError = Object.values(errors).flat()[0];
    return { error: firstError || "Invalid input data." };
  }

  try {
    // Check if job exists and is open
    const job = await db.job.findUnique({
      where: { id: validatedFields.data.jobId },
    });

    if (!job) {
      return { error: "Job not found." };
    }

    if (job.status !== 'OPEN') {
      return { error: "This job is no longer accepting applications." };
    }

    // Check if already applied
    const existingApplication = await db.application.findUnique({
      where: {
        jobId_workerId: {
          jobId: validatedFields.data.jobId,
          workerId: workerProfile.id,
        },
      },
    });

    if (existingApplication) {
      return { error: "You have already applied to this job." };
    }

    // Create application
    await db.application.create({
      data: {
        jobId: validatedFields.data.jobId,
        workerId: workerProfile.id,
        message: validatedFields.data.message,
        status: 'PENDING',
      },
    });

    revalidatePath('/dashboard/worker');
    revalidatePath(`/jobs/${validatedFields.data.jobId}`);
    
    return { success: "Application submitted successfully!" };
  } catch (error) {
    console.error("Application error:", error);
    return { error: "Failed to submit application. Please try again." };
  }
}

export async function updateApplicationStatus(prevState, formData) {
  const session = await auth();

  if (!session || !session.user?.id) {
    return { error: "Unauthorized access." };
  }

  const applicationId = formData.get("applicationId");
  const newStatus = formData.get("status");

  if (!applicationId || !newStatus) {
    return { error: "Invalid request." };
  }
  const allowedStatuses = ['PENDING', 'REVIEWING', 'SHORTLISTED', 'INTERVIEW', 'ACCEPTED', 'REJECTED'];
  if (!allowedStatuses.includes(newStatus)) return { error: "Invalid application status." };

  try {
    // Get the application with job to verify ownership
    const application = await db.application.findUnique({
      where: { id: applicationId },
      include: {
        job: true,
      },
    });

    if (!application) {
      return { error: "Application not found." };
    }

    // Verify the user owns the job
    if (application.job.clientId !== session.user.id) {
      return { error: "You don't have permission to update this application." };
    }

    // Update application status
    await db.application.update({
      where: { id: applicationId },
      data: { status: newStatus },
    });

    revalidatePath('/dashboard/client');
    
    return { success: "Application status updated!" };
  } catch (error) {
    console.error("Status update error:", error);
    return { error: "Failed to update status. Please try again." };
  }
}
