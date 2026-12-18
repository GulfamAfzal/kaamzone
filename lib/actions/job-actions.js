"use server";

import { z } from 'zod';
import { auth } from '../../auth.js';
import { db } from '../db.js';
import { JobPostSchema } from '../validations/job.js';
import { fieldErrorsOf, text } from '../forms.js';
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

const FIELDS = ['title', 'category', 'province', 'district', 'tehsil', 'workHours', 'startDate', 'startTime', 'totalDays', 'salaryPerDay', 'urgency', 'description'];

async function requireEmployerWithProfile() {
  const session = await auth();
  if (!session?.user?.id) return { error: "You must be logged in to post a job." };
  if (session.user.role !== 'JOB_PROVIDER') return { error: "Only employer accounts can post jobs." };
  const clientProfile = await db.clientProfile.findUnique({ where: { userId: session.user.id } });
  if (!clientProfile) return { error: "Please complete your employer profile before posting jobs." };
  return { session };
}

function parseJob(formData) {
  const raw = Object.fromEntries(FIELDS.map((f) => [f, text(formData, f)]));
  const validated = JobPostSchema.safeParse(raw);
  if (!validated.success) return { error: "Please fix the highlighted fields.", fieldErrors: fieldErrorsOf(validated.error) };
  const d = validated.data;
  return {
    data: {
      title: d.title, category: d.category, province: d.province, district: d.district, tehsil: d.tehsil,
      workHours: d.workHours, startDate: new Date(`${d.startDate}T00:00:00Z`), startTime: d.startTime,
      totalDays: d.totalDays, salaryPerDay: d.salaryPerDay,
      budget: d.totalDays * d.salaryPerDay, // BE-12: budget is calculated on the server
      urgency: d.urgency, description: d.description, // BE-08: shift details are separate columns
    },
  };
}

export async function createJob(prevState, formData) {
  const guard = await requireEmployerWithProfile();
  if (guard.error) return { error: guard.error };
  const parsed = parseJob(formData);
  if (parsed.error) return parsed;

  try {
    await db.job.create({ data: { ...parsed.data, clientId: guard.session.user.id, status: "OPEN" } });
  } catch (error) {
    console.error("Job creation failed:", error?.code);
    return { error: "The job could not be saved. Please try again." };
  }
  revalidatePath("/dashboard/client");
  revalidatePath("/jobs");
  redirect("/dashboard/client/jobs?posted=1");
}

// MF-09: the owner can edit a job while it is still open
export async function updateJob(prevState, formData) {
  const guard = await requireEmployerWithProfile();
  if (guard.error) return { error: guard.error };
  const jobId = z.string().uuid().safeParse(text(formData, 'jobId'));
  if (!jobId.success) return { error: "Invalid job." };
  const job = await db.job.findUnique({ where: { id: jobId.data }, select: { clientId: true, status: true } });
  if (!job || job.clientId !== guard.session.user.id) return { error: "You can only edit your own jobs." };
  if (job.status !== 'OPEN') return { error: "Only open jobs can be edited." };
  const parsed = parseJob(formData);
  if (parsed.error) return parsed;

  try {
    await db.job.update({ where: { id: jobId.data }, data: parsed.data });
  } catch (error) {
    console.error("Job update failed:", error?.code);
    return { error: "The job could not be updated. Please try again." };
  }
  revalidatePath(`/jobs/${jobId.data}`);
  revalidatePath("/dashboard/client/jobs");
  redirect(`/dashboard/client/jobs/${jobId.data}?updated=1`);
}

// Allowed status changes for the owner. Admins may set any status.
const OWNER_TRANSITIONS = {
  OPEN: ['CANCELLED'],
  CANCELLED: ['OPEN'],
  IN_PROGRESS: ['COMPLETED', 'OPEN'],
  COMPLETED: [],
};

// BE-11: always answers with a message; MF-10: owner can mark a job completed
export async function updateJobStatus(prevState, formData) {
  const session = await auth();
  const role = session?.user?.role;
  if (role !== 'JOB_PROVIDER' && role !== 'ADMIN') return { error: "You are not allowed to change job status." };
  const jobId = z.string().uuid().safeParse(text(formData, 'jobId'));
  const status = text(formData, 'status');
  if (!jobId.success || !['OPEN', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED'].includes(status)) return { error: "Invalid request." };

  const job = await db.job.findUnique({ where: { id: jobId.data }, select: { clientId: true, status: true } });
  if (!job) return { error: "Job not found." };
  if (role !== 'ADMIN') {
    if (job.clientId !== session.user.id) return { error: "You can only change your own jobs." };
    if (!OWNER_TRANSITIONS[job.status]?.includes(status)) return { error: `A ${job.status.replace('_', ' ').toLowerCase()} job cannot be changed to ${status.replace('_', ' ').toLowerCase()}.` };
  }

  await db.job.update({ where: { id: jobId.data }, data: { status } });
  revalidatePath('/dashboard/client');
  revalidatePath('/dashboard/client/jobs');
  revalidatePath(`/dashboard/client/jobs/${jobId.data}`);
  revalidatePath(`/jobs/${jobId.data}`);
  return { success: `Job marked as ${status.replace('_', ' ').toLowerCase()}.` };
}
