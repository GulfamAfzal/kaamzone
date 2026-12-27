// WB-201: white-box path tests for updateWorkerProfile (lib/actions/worker-actions.js, build cf034ab).
// One test per feasible independent path; see testing/3-design/M3-WB-201-update-worker-profile.md.
// Collaborators are mocked: auth, db, next/cache, next/navigation, fs/promises and the 'server-only' guard.
// lib/uploads.js runs for real (type, size and signature checks), writing to the mocked fs/promises.
import { describe, test, expect, vi, beforeEach } from 'vitest';

vi.mock('server-only', () => ({}));
vi.mock('../../../auth.js', () => ({ auth: vi.fn() }));
vi.mock('../../../lib/db.js', () => ({ db: { workerProfile: { findUnique: vi.fn(), upsert: vi.fn() } } }));
vi.mock('next/cache', () => ({ revalidatePath: vi.fn() }));
vi.mock('next/navigation', () => ({
  redirect: vi.fn((url) => { throw new Error(`NEXT_REDIRECT ${url}`); }),
}));
vi.mock('fs/promises', () => {
  const fns = { mkdir: vi.fn(), writeFile: vi.fn(), unlink: vi.fn() };
  return { ...fns, default: fns };
});

const { auth } = await import('../../../auth.js');
const { db } = await import('../../../lib/db.js');
const { revalidatePath } = await import('next/cache');
const fs = await import('fs/promises');
const { updateWorkerProfile } = await import('../../../lib/actions/worker-actions.js');

const USER = 'user-wb201';
const OLD = { front: `${USER}/front-1.png`, back: `${USER}/back-1.png` };
const PNG = [137, 80, 78, 71, 13, 10, 26, 10];
const JPG = [0xff, 0xd8, 0xff, 0xe0];
const MB5 = 5 * 1024 * 1024;

const image = (sig, name, type, size = 64) => {
  const bytes = new Uint8Array(size);
  bytes.set(sig);
  return new File([bytes], name, { type });
};
const png = (name = 'front.png') => image(PNG, name, 'image/png');
const jpg = (name = 'back.jpg') => image(JPG, name, 'image/jpeg');

const VALID = {
  fullName: 'Ali Raza', phoneNumber: '03001234567', cnicNumber: '3520212345671',
  province: 'Punjab', district: 'Lahore', tehsil: 'Lahore City', skills: 'Plumber,Electrician',
  paymentType: 'JazzCash', accountNumber: '03001234567', bio: 'Experienced plumber with ten years of work.',
};

function form(overrides = {}, files = {}) {
  const fd = new FormData();
  for (const [k, v] of Object.entries({ ...VALID, ...overrides })) fd.append(k, v);
  for (const [k, f] of Object.entries(files)) fd.append(k, f);
  return fd;
}

const existingRow = (extra = {}) => ({
  id: 'wp1', userId: USER, ...VALID, skills: ['Plumber', 'Electrician'], bio: 'An older bio that is long enough.',
  cnicImages: JSON.stringify(OLD), isVerified: true, rejectionReason: null, ...extra,
});

const worker = () => auth.mockResolvedValue({ user: { id: USER, role: 'WORKER' } });
const upsertArgs = () => db.workerProfile.upsert.mock.calls[0][0];
const unlinked = () => fs.unlink.mock.calls.map(([p]) => p);
const written = () => fs.writeFile.mock.calls.map(([p]) => p);

beforeEach(() => {
  vi.clearAllMocks();
  vi.spyOn(console, 'error').mockImplementation(() => {});
  fs.mkdir.mockResolvedValue(undefined);
  fs.writeFile.mockResolvedValue(undefined);
  fs.unlink.mockResolvedValue(undefined);
  db.workerProfile.findUnique.mockResolvedValue(existingRow());
  db.workerProfile.upsert.mockResolvedValue({});
});

describe('WB-201 updateWorkerProfile: independent paths', () => {
  test('TC-M3-201 P1 no session: refused, nothing read or saved', async () => {
    auth.mockResolvedValue(null);
    const res = await updateWorkerProfile(null, form());
    expect(res.error).toBe('Please sign in again.');
    expect(res.success).toBeUndefined();
    expect(db.workerProfile.findUnique).not.toHaveBeenCalled();
    expect(db.workerProfile.upsert).not.toHaveBeenCalled();
  });

  test('TC-M3-202 P2 signed in as JOB_PROVIDER: refused, nothing saved', async () => {
    auth.mockResolvedValue({ user: { id: USER, role: 'JOB_PROVIDER' } });
    const res = await updateWorkerProfile(null, form());
    expect(res.error).toBe('Only worker accounts can update a worker profile.');
    expect(db.workerProfile.findUnique).not.toHaveBeenCalled();
    expect(db.workerProfile.upsert).not.toHaveBeenCalled();
  });

  test('TC-M3-203 P3 invalid field (mobile "0300"): rejected with an error on phoneNumber only', async () => {
    worker();
    const res = await updateWorkerProfile(null, form({ phoneNumber: '0300' }));
    expect(res.error).toBeTruthy();
    expect(res.fieldErrors.phoneNumber).toBeTruthy();
    expect(Object.keys(res.fieldErrors)).toEqual(['phoneNumber']);
    expect(db.workerProfile.findUnique).not.toHaveBeenCalled();
    expect(db.workerProfile.upsert).not.toHaveBeenCalled();
  });

  test('TC-M3-204 P4 edit, only the front image replaced: not saved, both sides demanded', async () => {
    worker();
    const res = await updateWorkerProfile(null, form({}, { cnicFront: png() }));
    expect(res.error).toBe('Upload both sides of the CNIC together.');
    expect(res.fieldErrors).toBeTruthy();
    expect(fs.writeFile).not.toHaveBeenCalled();
    expect(db.workerProfile.upsert).not.toHaveBeenCalled();
  });

  test('TC-M3-205 P5 edit, only the back image replaced: not saved, both sides demanded', async () => {
    worker();
    const res = await updateWorkerProfile(null, form({}, { cnicBack: jpg() }));
    expect(res.error).toBe('Upload both sides of the CNIC together.');
    expect(res.fieldErrors).toBeTruthy();
    expect(fs.writeFile).not.toHaveBeenCalled();
    expect(db.workerProfile.upsert).not.toHaveBeenCalled();
  });

  test('TC-M3-206 P6 new profile without CNIC images: not saved, both image fields flagged', async () => {
    worker();
    db.workerProfile.findUnique.mockResolvedValue(null);
    const res = await updateWorkerProfile(null, form());
    expect(res.error).toBe('Both sides of the CNIC are required.');
    expect(res.fieldErrors.cnicFront).toBeTruthy();
    expect(res.fieldErrors.cnicBack).toBeTruthy();
    expect(db.workerProfile.upsert).not.toHaveBeenCalled();
  });

  test('TC-M3-207 P7 bad image (front 5 MB + 1 byte; back fake signature): FR-19 messages, nothing written', async () => {
    worker();
    const big = image(JPG, 'front.jpg', 'image/jpeg', MB5 + 1);
    const res1 = await updateWorkerProfile(null, form({}, { cnicFront: big, cnicBack: png('back.png') }));
    expect(res1.error).toBe('Upload JPG or PNG images up to 5 MB each.');
    expect(res1.fieldErrors.cnicFront).toBe('Upload JPG or PNG images up to 5 MB each.');

    const fake = new File([new TextEncoder().encode('<html>not an image</html>')], 'back.png', { type: 'image/png' });
    const res2 = await updateWorkerProfile(null, form({}, { cnicFront: png(), cnicBack: fake }));
    expect(res2.error).toBe('The file is not a real JPG or PNG image.');

    expect(fs.writeFile).not.toHaveBeenCalled();
    expect(db.workerProfile.upsert).not.toHaveBeenCalled();
  });

  test('TC-M3-208 P8 disk error writing the back image: not saved and the front image written is deleted (FR-20)', async () => {
    worker();
    fs.writeFile.mockImplementation(async (p) => {
      if (String(p).includes('back-')) throw Object.assign(new Error('no space'), { code: 'ENOSPC' });
    });
    const res = await updateWorkerProfile(null, form({}, { cnicFront: png(), cnicBack: jpg() }));
    expect(res.error).toBe('Images could not be saved. Please try again.');
    expect(db.workerProfile.upsert).not.toHaveBeenCalled();
    const frontWritten = written().filter((p) => String(p).includes('front-'));
    expect(frontWritten).toHaveLength(1);
    // FR-20: "If the profile cannot be saved, the new images shall be deleted"
    expect(unlinked()).toContain(frontWritten[0]);
  });

  test('TC-M3-209 P9 create with valid fields and both images: saved pending, images in the private folder', async () => {
    worker();
    db.workerProfile.findUnique.mockResolvedValue(null);
    const res = await updateWorkerProfile(null, form({}, { cnicFront: png(), cnicBack: jpg() }));
    expect(res.success).toBe('Profile saved and sent for verification. An administrator will review your CNIC.');
    expect(db.workerProfile.upsert).toHaveBeenCalledTimes(1);
    const { where, create } = upsertArgs();
    expect(where).toEqual({ userId: USER });
    expect(create).toMatchObject({ userId: USER, fullName: 'Ali Raza', skills: ['Plumber', 'Electrician'], isVerified: false, rejectionReason: null });
    const imgs = JSON.parse(create.cnicImages);
    expect(imgs.front).toMatch(new RegExp(`^${USER}/front-\\d+\\.png$`));
    expect(imgs.back).toMatch(new RegExp(`^${USER}/back-\\d+\\.jpg$`));
    expect(written()).toHaveLength(2);
    for (const p of written()) {
      expect(p).toContain('secure_uploads');
      expect(p).not.toMatch(/[\\/]public[\\/]/);
    }
    expect(fs.unlink).not.toHaveBeenCalled();
    expect(revalidatePath).toHaveBeenCalledWith('/dashboard/worker');
  });

  test('TC-M3-210 P10 verified profile, both images replaced, name and CNIC same: reset to pending, old files deleted', async () => {
    worker();
    const res = await updateWorkerProfile(null, form({}, { cnicFront: png(), cnicBack: jpg() }));
    expect(res.success).toBe('Profile saved and sent for verification. An administrator will review your CNIC.');
    const { update } = upsertArgs();
    expect(update).toMatchObject({ isVerified: false, rejectionReason: null });
    const imgs = JSON.parse(update.cnicImages);
    expect(imgs.front).not.toBe(OLD.front);
    expect(imgs.back).not.toBe(OLD.back);
    const gone = unlinked().map(String);
    expect(gone.some((p) => p.endsWith(OLD.front))).toBe(true);
    expect(gone.some((p) => p.endsWith(OLD.back))).toBe(true);
  });

  test('TC-M3-211 P11 verified profile, only the bio changed, no images: saved, status kept, images kept', async () => {
    worker();
    const res = await updateWorkerProfile(null, form());
    expect(res.success).toBe('Profile updated. Your verification status did not change.');
    const { update } = upsertArgs();
    expect(update).not.toHaveProperty('isVerified');
    expect(update).not.toHaveProperty('rejectionReason');
    expect(JSON.parse(update.cnicImages)).toEqual(OLD);
    expect(update.bio).toBe(VALID.bio);
    expect(fs.writeFile).not.toHaveBeenCalled();
    expect(fs.unlink).not.toHaveBeenCalled();
  });

  test('TC-M3-212 P12 verified profile, full name changed, no images: reset to pending', async () => {
    worker();
    const res = await updateWorkerProfile(null, form({ fullName: 'Ali Raza Khan' }));
    expect(res.success).toBe('Profile saved and sent for verification. An administrator will review your CNIC.');
    expect(upsertArgs().update).toMatchObject({ fullName: 'Ali Raza Khan', isVerified: false, rejectionReason: null });
    expect(JSON.parse(upsertArgs().update.cnicImages)).toEqual(OLD);
  });

  test('TC-M3-213 P13 rejected profile, CNIC number changed, no images: reset to pending, reason cleared', async () => {
    worker();
    db.workerProfile.findUnique.mockResolvedValue(existingRow({ isVerified: false, rejectionReason: 'Blurry image' }));
    const res = await updateWorkerProfile(null, form({ cnicNumber: '3520298765431' }));
    expect(res.success).toBe('Profile saved and sent for verification. An administrator will review your CNIC.');
    expect(upsertArgs().update).toMatchObject({ cnicNumber: '3520298765431', isVerified: false, rejectionReason: null });
  });

  test('TC-M3-214 P14 database failure on a plain edit: not saved, generic error, stored images untouched', async () => {
    worker();
    db.workerProfile.upsert.mockRejectedValue(Object.assign(new Error('db down'), { code: 'P1001' }));
    const res = await updateWorkerProfile(null, form());
    expect(res.error).toBe('Profile could not be saved. Please try again.');
    expect(res.success).toBeUndefined();
    expect(fs.unlink).not.toHaveBeenCalled();
    expect(revalidatePath).not.toHaveBeenCalled();
  });

  test('TC-M3-215 P15 database failure after both new images were written: the new images are deleted, the old kept (FR-20)', async () => {
    worker();
    db.workerProfile.upsert.mockRejectedValue(Object.assign(new Error('db down'), { code: 'P1001' }));
    const res = await updateWorkerProfile(null, form({}, { cnicFront: png(), cnicBack: jpg() }));
    expect(res.error).toBe('Profile could not be saved. Please try again.');
    const newPaths = written().map(String);
    expect(newPaths).toHaveLength(2);
    expect(unlinked().map(String).sort()).toEqual(newPaths.sort());
    expect(unlinked().map(String).some((p) => p.endsWith(OLD.front) || p.endsWith(OLD.back))).toBe(false);
  });

  test('TC-M3-216 P16 database failure on a name change: not saved, generic error, nothing deleted', async () => {
    worker();
    db.workerProfile.upsert.mockRejectedValue(new Error('connection reset'));
    const res = await updateWorkerProfile(null, form({ fullName: 'Ali Raza Khan' }));
    expect(upsertArgs().update).toMatchObject({ isVerified: false });
    expect(res.error).toBe('Profile could not be saved. Please try again.');
    expect(res.success).toBeUndefined();
    expect(fs.unlink).not.toHaveBeenCalled();
  });

  test('TC-M3-217 P17 duplicate CNIC (P2002, meta.target names the CNIC key): error next to cnicNumber', async () => {
    worker();
    db.workerProfile.upsert.mockRejectedValue(Object.assign(new Error('Unique constraint failed'), {
      code: 'P2002', meta: { target: 'WorkerProfile_cnicNumber_key' },
    }));
    const res = await updateWorkerProfile(null, form());
    expect(res.error).toBe('This CNIC or phone number is already used by another worker.');
    expect(res.fieldErrors).toEqual({ cnicNumber: 'Already registered.' });
  });

  test('TC-M3-218 P18 duplicate mobile (P2002, meta.target names the phone key): error next to phoneNumber', async () => {
    worker();
    db.workerProfile.upsert.mockRejectedValue(Object.assign(new Error('Unique constraint failed'), {
      code: 'P2002', meta: { target: 'WorkerProfile_phoneNumber_key' },
    }));
    const res = await updateWorkerProfile(null, form());
    expect(res.error).toBe('This CNIC or phone number is already used by another worker.');
    expect(res.fieldErrors).toEqual({ phoneNumber: 'Already registered.' });
  });

  test('TC-M3-219 P19 duplicate CNIC as Prisma 7.4.1 + MariaDB adapter reports it (no meta.target): error next to cnicNumber', async () => {
    worker();
    // Shape built by @prisma/client 7.4.1 runtime (meta = { modelName, driverAdapterError }) from
    // @prisma/adapter-mariadb mapDriverError for MySQL errno 1062.
    db.workerProfile.upsert.mockRejectedValue(Object.assign(new Error('Unique constraint failed on the constraint: `WorkerProfile_cnicNumber_key`'), {
      code: 'P2002',
      meta: {
        modelName: 'WorkerProfile',
        driverAdapterError: {
          name: 'DriverAdapterError',
          cause: {
            originalCode: '1062',
            originalMessage: "Duplicate entry '3520212345671' for key 'WorkerProfile_cnicNumber_key'",
            kind: 'UniqueConstraintViolation',
            constraint: { index: 'WorkerProfile_cnicNumber_key' },
          },
        },
      },
    }));
    const res = await updateWorkerProfile(null, form());
    expect(res.error).toBe('This CNIC or phone number is already used by another worker.');
    // FR-18 / BR-03: the duplicate is the CNIC, so the error belongs next to the CNIC field
    expect(res.fieldErrors).toEqual({ cnicNumber: 'Already registered.' });
  });
});
