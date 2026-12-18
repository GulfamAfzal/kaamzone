"use server";

import { auth } from '../../auth.js';
import { db } from '../db.js';
import { ClientProfileSchema } from '../validations/client.js';
import { fieldErrorsOf, text } from '../forms.js';
import { hasFile, saveCnicImages, parseImages, deleteImages, UploadError } from '../uploads.js';
import { revalidatePath } from 'next/cache';

// MF-07: create or update the employer profile. MF-08: employer CNIC images.
export async function saveClientProfile(prevState, formData) {
  const session = await auth();
  if (!session?.user?.id) return { error: "Please sign in again." };
  if (session.user.role !== 'JOB_PROVIDER') return { error: "This profile is only available to employer accounts." };

  const validated = ClientProfileSchema.safeParse({
    fullName: text(formData, "fullName"),
    cnicNumber: text(formData, "cnicNumber"),
    phoneNumber: text(formData, "phoneNumber"),
    paymentType: text(formData, "paymentType"),
    accountNumber: text(formData, "accountNumber"),
    province: text(formData, "province"),
    district: text(formData, "district"),
    tehsil: text(formData, "tehsil"),
  });
  // FE-04: every field error goes back to the form
  if (!validated.success) return { error: "Please fix the highlighted fields.", fieldErrors: fieldErrorsOf(validated.error) };

  let existing;
  try {
    existing = await db.clientProfile.findUnique({ where: { userId: session.user.id } });
  } catch {
    return { error: "Service temporarily unavailable. Please try again." };
  }
  const oldImages = parseImages(existing?.cnicImages);
  const frontFile = formData.get("cnicFront");
  const backFile = formData.get("cnicBack");
  const newUpload = hasFile(frontFile) || hasFile(backFile);
  if (newUpload && !(hasFile(frontFile) && hasFile(backFile))) return { error: "Upload both sides of the CNIC together.", fieldErrors: { cnicFront: "Both sides are required." } };
  if (!newUpload && !oldImages) return { error: "Both sides of the CNIC are required for verification.", fieldErrors: { cnicFront: "Required.", cnicBack: "Required." } };

  let newImages = null;
  try {
    if (newUpload) newImages = await saveCnicImages(session.user.id, frontFile, backFile);
  } catch (error) {
    if (error instanceof UploadError) return { error: error.message, fieldErrors: { cnicFront: error.message } };
    return { error: "Images could not be saved. Please try again." };
  }

  const identityChanged = !existing || newUpload || existing.fullName !== validated.data.fullName || existing.cnicNumber !== validated.data.cnicNumber;
  const data = {
    ...validated.data,
    cnicImages: JSON.stringify(newImages || oldImages),
    ...(identityChanged ? { isVerified: false, rejectionReason: null } : {}),
  };

  try {
    await db.clientProfile.upsert({ where: { userId: session.user.id }, update: data, create: { ...data, userId: session.user.id } });
  } catch (error) {
    await deleteImages(newImages);
    if (error?.code === 'P2002') {
      const field = String(error.meta?.target || '').includes('cnic') ? 'cnicNumber' : 'phoneNumber';
      return { error: "This CNIC or phone number is already used by another employer.", fieldErrors: { [field]: "Already registered." } };
    }
    console.error("Client profile save failed:", error?.code);
    return { error: "Profile could not be saved. Please try again." };
  }

  if (newImages) await deleteImages(oldImages);
  revalidatePath('/dashboard/client');
  return {
    success: existing ? (identityChanged ? "Profile updated and sent for verification again." : "Profile updated.") : "Profile created. You can now post jobs.",
    created: !existing,
  };
}
