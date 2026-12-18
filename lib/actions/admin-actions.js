'use server';
import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { auth } from '@/auth.js';
import { db } from '@/lib/db.js';

export async function setAccountStatus(formData) {
  const session = await auth();
  if (session?.user?.role !== 'ADMIN') return;
  const id = z.string().uuid().safeParse(formData.get('userId'));
  const active = formData.get('active') === 'true';
  if (!id.success || id.data === session.user.id) return;
  await db.user.update({ where: { id: id.data }, data: { isActive: active } });
  revalidatePath('/admin');
}
