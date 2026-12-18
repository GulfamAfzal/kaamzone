"use server";
import { mkdir, writeFile } from 'fs/promises';
import { join } from 'path';
import { revalidatePath } from "next/cache";
import { auth } from "../../auth.js";
import { db } from "../db.js";
import { WorkerProfileSchema } from "../validations/worker.js";

const MAX_ID_FILE_SIZE = 5 * 1024 * 1024;
const ALLOWED_IMAGE_TYPES = new Set(['image/jpeg', 'image/png']);
async function readVerifiedImage(file) {
  if (!ALLOWED_IMAGE_TYPES.has(file.type) || file.size > MAX_ID_FILE_SIZE) throw new Error('INVALID_ID_FILE');
  const buffer = Buffer.from(await file.arrayBuffer());
  const jpeg = buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  const png = buffer.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
  if (!jpeg && !png) throw new Error('INVALID_ID_FILE');
  return { buffer, extension: jpeg ? 'jpg' : 'png' };
}

export async function updateWorkerProfile(prevState, formData) {
  const session = await auth();
  if (!session?.user?.id) return { error: "Please sign in again." };
  if (session.user.role !== 'WORKER') return { error: "Only worker accounts can update a worker profile." };
  const frontFile = formData.get("cnicFront");
  const backFile = formData.get("cnicBack");
  if (!frontFile?.size || !backFile?.size) return { error: "Both sides of the CNIC are required." };

  const skills = String(formData.get("skills") || '').split(',').map(value => value.trim()).filter(Boolean);
  const validated = WorkerProfileSchema.safeParse({
    fullName: formData.get("fullName"), phoneNumber: formData.get("phoneNumber"), cnicNumber: formData.get("cnicNumber"),
    province: formData.get("province"), district: formData.get("district"), tehsil: formData.get("tehsil"), skills,
    paymentType: formData.get("paymentType"), accountNumber: formData.get("accountNumber"), bio: formData.get("bio"),
  });
  if (!validated.success) return { error: Object.values(validated.error.flatten().fieldErrors).flat()[0] || "Check all profile fields." };

  try {
    const [front, back] = await Promise.all([readVerifiedImage(frontFile), readVerifiedImage(backFile)]);
    const workerDir = join(process.cwd(), 'secure_uploads', session.user.id);
    await mkdir(workerDir, { recursive: true });
    const frontPath = join(workerDir, `front.${front.extension}`);
    const backPath = join(workerDir, `back.${back.extension}`);
    await Promise.all([writeFile(frontPath, front.buffer), writeFile(backPath, back.buffer)]);
    const data = { ...validated.data, cnicEncrypted: JSON.stringify({ front: frontPath, back: backPath }), isVerified: false };
    await db.workerProfile.upsert({ where: { userId: session.user.id }, update: data, create: { ...data, userId: session.user.id } });
    revalidatePath("/dashboard/worker");
    return { success: "Profile submitted for verification." };
  } catch (error) {
    if (error.message === 'INVALID_ID_FILE') return { error: 'Upload JPG or PNG images up to 5 MB each.' };
    console.error("Worker profile update failed:", error.code);
    return { error: 'Profile could not be saved. Please try again.' };
  }
}
