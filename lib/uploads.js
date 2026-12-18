import 'server-only';
import { mkdir, writeFile, unlink } from 'fs/promises';
import { isAbsolute, join, normalize, sep } from 'path';

export const UPLOAD_ROOT = join(process.cwd(), 'secure_uploads');
export const MAX_ID_FILE_SIZE = 5 * 1024 * 1024; // 5 MB each; body limit is 12 MB in next.config.mjs (BE-03)
const ALLOWED_IMAGE_TYPES = new Set(['image/jpeg', 'image/png']);

export class UploadError extends Error {}

export function hasFile(file) {
  return Boolean(file && typeof file === 'object' && file.size > 0);
}

// Checks type, size and the real file signature (not only the extension).
export async function readVerifiedImage(file) {
  if (!ALLOWED_IMAGE_TYPES.has(file.type) || file.size > MAX_ID_FILE_SIZE) {
    throw new UploadError('Upload JPG or PNG images up to 5 MB each.');
  }
  const buffer = Buffer.from(await file.arrayBuffer());
  const jpeg = buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  const png = buffer.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
  if (!jpeg && !png) throw new UploadError('The file is not a real JPG or PNG image.');
  return { buffer, extension: jpeg ? 'jpg' : 'png', contentType: jpeg ? 'image/jpeg' : 'image/png' };
}

// Saves both CNIC sides with unique names. Returns paths relative to UPLOAD_ROOT.
export async function saveCnicImages(userId, frontFile, backFile) {
  const [front, back] = await Promise.all([readVerifiedImage(frontFile), readVerifiedImage(backFile)]);
  await mkdir(join(UPLOAD_ROOT, userId), { recursive: true });
  const stamp = Date.now();
  const paths = { front: `${userId}/front-${stamp}.${front.extension}`, back: `${userId}/back-${stamp}.${back.extension}` };
  await Promise.all([
    writeFile(join(UPLOAD_ROOT, paths.front), front.buffer),
    writeFile(join(UPLOAD_ROOT, paths.back), back.buffer),
  ]);
  return paths;
}

export function parseImages(json) {
  if (!json) return null;
  try {
    const value = JSON.parse(json);
    return value?.front && value?.back ? value : null;
  } catch {
    return null;
  }
}

// Turns a stored path (relative, or an old absolute path) into a safe absolute path inside UPLOAD_ROOT.
export function resolveUploadPath(stored) {
  if (!stored) return null;
  const full = normalize(isAbsolute(stored) ? stored : join(UPLOAD_ROOT, stored));
  return full.startsWith(UPLOAD_ROOT + sep) ? full : null;
}

export async function deleteImages(images) {
  if (!images) return;
  await Promise.all([images.front, images.back].map(async (p) => {
    const full = resolveUploadPath(p);
    if (full) await unlink(full).catch(() => {});
  }));
}
