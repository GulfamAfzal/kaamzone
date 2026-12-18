// lib/actions/auth-actions.js
'use server';

import { signIn, signOut } from '../../auth.js';
import { AuthError } from 'next-auth';
import { db } from '../db.js';
import bcrypt from 'bcryptjs';
import { z } from 'zod';

const RegisterSchema = z.object({
  email: z.string().trim().toLowerCase().email("Invalid email address").max(254),
  password: z.string().min(8, "Password must be at least 8 characters").max(72)
    .regex(/[A-Z]/, "Password must include an uppercase letter")
    .regex(/[a-z]/, "Password must include a lowercase letter")
    .regex(/[0-9]/, "Password must include a number"),
  confirmPassword: z.string(),
  role: z.enum(['WORKER', 'JOB_PROVIDER'], {
    errorMap: () => ({ message: "Please select a valid role" }),
  }),
}).refine(data => data.password === data.confirmPassword, { path: ['confirmPassword'], message: 'Passwords do not match' });

export async function authenticate(prevState, formData) {
  // BE-15: use the same normalised e-mail as the login check
  const email = String(formData.get('email') || '').trim().toLowerCase();
  
  try {
    // 1. Perform authentication without automatic server-side redirect
    await signIn('credentials', {
      email,
      password: formData.get('password'),
      redirect: false,
    });
    
    // 2. Query the database to find the user's specific role
    const user = await db.user.findUnique({
      where: { email },
      select: { role: true }
    });

    if (!user) return 'User account not found.';

    // 3. Return the dashboard for this role (BE-02: includes ADMIN)
    const home = { ADMIN: '/admin', WORKER: '/dashboard/worker', JOB_PROVIDER: '/dashboard/client' };
    return { success: true, role: user.role, redirectTo: home[user.role] || '/dashboard' };
    
  } catch (error) {
    if (error instanceof AuthError) {
      switch (error.type) {
        case 'CredentialsSignin':
          return 'Invalid email or password.';
        default:
          return 'An authentication error occurred.';
      }
    }
    // Critical: Do not catch Next.js redirect errors if you use server-side redirects
    throw error;
  }
}

export async function registerUser(prevState, formData) {
  const email = formData.get('email');
  const password = formData.get('password');
  const confirmPassword = formData.get('confirmPassword');
  const role = formData.get('role');

  const validatedFields = RegisterSchema.safeParse({ email, password, confirmPassword, role });

  if (!validatedFields.success) {
    const errors = validatedFields.error.flatten().fieldErrors;
    const firstError = Object.values(errors).flat()[0];
    return { error: firstError || "Invalid input data." };
  }

  const { email: validatedEmail, password: validatedPassword, role: validatedRole } = validatedFields.data;

  try {
    const existingUser = await db.user.findUnique({ where: { email: validatedEmail } });
    if (existingUser) return { error: 'Email already in use.' };

    const hashedPassword = await bcrypt.hash(validatedPassword, 12);

    await db.user.create({
      data: {
        email: validatedEmail,
        passwordHash: hashedPassword,
        role: validatedRole,
      },
    });

    return { success: 'Account created! Redirecting to login...' };
  } catch {
    return { error: 'Account could not be created. Please try again.' };
  }
}

// MF-05: sign out from anywhere (navbar, admin panel, dashboards)
export async function logout() {
  await signOut({ redirectTo: '/login' });
}
