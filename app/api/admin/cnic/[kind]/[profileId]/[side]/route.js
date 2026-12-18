import { readFile } from 'fs/promises';
import { auth } from '@/auth.js';
import { db } from '@/lib/db.js';
import { parseImages, resolveUploadPath } from '@/lib/uploads.js';

// MF-03: CNIC images are streamed only to administrators, never from a public folder.
export async function GET(request, { params }) {
  const session = await auth();
  if (session?.user?.role !== 'ADMIN') return new Response('Not found', { status: 404 });

  const { kind, profileId, side } = await params;
  if (!['worker', 'client'].includes(kind) || !['front', 'back'].includes(side)) return new Response('Not found', { status: 404 });

  const model = kind === 'worker' ? db.workerProfile : db.clientProfile;
  const profile = await model.findUnique({ where: { id: profileId }, select: { cnicImages: true } }).catch(() => null);
  const path = resolveUploadPath(parseImages(profile?.cnicImages)?.[side]);
  if (!path) return new Response('Not found', { status: 404 });

  try {
    const file = await readFile(path);
    const type = file[0] === 0x89 ? 'image/png' : 'image/jpeg';
    return new Response(file, { headers: { 'Content-Type': type, 'Cache-Control': 'private, no-store', 'X-Content-Type-Options': 'nosniff' } });
  } catch {
    return new Response('Not found', { status: 404 });
  }
}
