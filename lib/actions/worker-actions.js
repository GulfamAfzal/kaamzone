"use server";
import { revalidatePath } from "next/cache";
import { auth } from "../../auth.js";
import { db } from "../db.js";
import { WorkerProfileSchema } from "../validations/worker.js";
import { fieldErrorsOf, text } from "../forms.js";
import { hasFile, saveCnicImages, parseImages, deleteImages, UploadError } from "../uploads.js";

export async function updateWorkerProfile(prevState, formData) {
  const session = await auth();
  if (!session?.user?.id) return { error: "Please sign in again." };
  if (session.user.role !== 'WORKER') return { error: "Only worker accounts can update a worker profile." };

  // FE-01: skills arrive once, as a comma separated hidden field
  const skills = text(formData, "skills").split(',').map((value) => value.trim()).filter(Boolean);
  const validated = WorkerProfileSchema.safeParse({
    fullName: text(formData, "fullName"), phoneNumber: text(formData, "phoneNumber"), cnicNumber: text(formData, "cnicNumber"),
    province: text(formData, "province"), district: text(formData, "district"), tehsil: text(formData, "tehsil"), skills,
    paymentType: text(formData, "paymentType"), accountNumber: text(formData, "accountNumber"), bio: text(formData, "bio"),
  });
  if (!validated.success) return { error: "Please fix the highlighted fields.", fieldErrors: fieldErrorsOf(validated.error) };

  const existing = await db.workerProfile.findUnique({ where: { userId: session.user.id } });
  const oldImages = parseImages(existing?.cnicImages);
  const frontFile = formData.get("cnicFront");
  const backFile = formData.get("cnicBack");
  const newUpload = hasFile(frontFile) || hasFile(backFile);

  // MF-06: images are required only for a new profile; when replacing, both sides are needed
  if (newUpload && !(hasFile(frontFile) && hasFile(backFile))) return { error: "Upload both sides of the CNIC together.", fieldErrors: { cnicFront: "Both sides are required." } };
  if (!newUpload && !oldImages) return { error: "Both sides of the CNIC are required.", fieldErrors: { cnicFront: "Required.", cnicBack: "Required." } };

  let newImages = null;
  try {
    if (newUpload) newImages = await saveCnicImages(session.user.id, frontFile, backFile);
  } catch (error) {
    if (error instanceof UploadError) return { error: error.message, fieldErrors: { cnicFront: error.message } };
    console.error("CNIC upload failed:", error?.code);
    return { error: "Images could not be saved. Please try again." };
  }

  // BE-09 / MF-02: verification is reset only when identity details change
  const identityChanged = !existing || newUpload || existing.fullName !== validated.data.fullName || existing.cnicNumber !== validated.data.cnicNumber;
  const data = {
    ...validated.data,
    cnicImages: JSON.stringify(newImages || oldImages),
    ...(identityChanged ? { isVerified: false, rejectionReason: null } : {}),
  };

  try {
    await db.workerProfile.upsert({ where: { userId: session.user.id }, update: data, create: { ...data, userId: session.user.id } });
  } catch (error) {
    // BE-13: remove the files we just wrote if the database save fails
    await deleteImages(newImages);
    if (error?.code === 'P2002') {
      const field = String(error.meta?.target || '').includes('cnic') ? 'cnicNumber' : 'phoneNumber';
      return { error: "This CNIC or phone number is already used by another worker.", fieldErrors: { [field]: "Already registered." } };
    }
    console.error("Worker profile update failed:", error?.code);
    return { error: 'Profile could not be saved. Please try again.' };
  }

  if (newImages) await deleteImages(oldImages);
  revalidatePath("/dashboard/worker");
  revalidatePath("/workers");
  return {
    success: identityChanged
      ? "Profile saved and sent for verification. An administrator will review your CNIC."
      : "Profile updated. Your verification status did not change.",
  };
}
