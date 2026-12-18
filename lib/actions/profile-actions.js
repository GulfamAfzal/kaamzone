"use server";

import { auth } from '../../auth.js';
import { db } from '../db.js';
import { ClientProfileSchema } from '../validations/client.js'; 
import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';

export async function createClientProfile(prevState, formData) {

  // 1. Authentication Check
  const session = await auth();
  if (!session || !session.user) {
    return { error: "Unauthorized access." };
  }
  if (session.user.role !== 'JOB_PROVIDER') return { error: "This profile is only available to employer accounts." };

  // 2. Extract and Debug FormData
  // We manually pull 'accountNumber' to ensure it's not null
  const accountNumber = formData.get("accountNumber");
  const paymentType = formData.get("paymentType");

  const rawData = {
    fullName: formData.get("fullName"),
    cnicNumber: formData.get("cnicNumber"),
    // If your schema uses phoneNumber, ensure we provide one
    phoneNumber: formData.get("phoneNumber"),
    paymentType: paymentType, 
    accountNumber: accountNumber,
    province: formData.get("province"),
    district: formData.get("district"),
    tehsil: formData.get("tehsil"),
  };


  // 3. Mandatory Field Check (Prevent Null Constraint Violation)
  if (!rawData.accountNumber || rawData.accountNumber === "") {
    return { 
      error: "Account Number is mandatory for identity verification.", 
      inputs: rawData 
    };
  }

  // 4. One-Time Entry Check
  try {
    const existingProfile = await db.clientProfile.findUnique({
      where: { userId: session.user.id }
    });

    if (existingProfile) {
      return { error: "Profile already exists.", inputs: rawData };
    }
  } catch (e) {
    console.error("Client profile lookup failed");
    return { error: "Service temporarily unavailable.", inputs: rawData };
  }

  // 5. Zod Validation
  const validated = ClientProfileSchema.safeParse(rawData);
  if (!validated.success) {
    const errors = validated.error.flatten().fieldErrors;
    return { fieldErrors: errors, inputs: rawData };
  }

  // 6. Database Write
  try {
    await db.clientProfile.create({
      data: {
        userId: session.user.id,
        fullName: validated.data.fullName,
        cnicNumber: validated.data.cnicNumber,
        phoneNumber: validated.data.phoneNumber,
        paymentType: validated.data.paymentType,
        accountNumber: validated.data.accountNumber,
        province: validated.data.province,
        district: validated.data.district,
        tehsil: validated.data.tehsil,
        isVerified: false,
      },
    });
    revalidatePath('/dashboard/client');
  } catch (error) {
    console.error("Client profile creation failed");
    return { 
      error: "Database error. Ensure CNIC is unique.", 
      inputs: rawData 
    };
  }

  // 7. Success Redirect (Must be outside try-catch)
  redirect('/dashboard/client');
}
