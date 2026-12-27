// Unit tests for the CNIC image checks in lib/uploads.js (FR-19, VR-25).
// Oracle: Expected column of the M3/M4 designs. 5 MB taken as 5,242,880 bytes (pending Q-06).
import { describe, test, expect, vi, beforeEach } from 'vitest';

// lib/uploads.js imports 'server-only' (Next.js guard) and writes with fs/promises: mock both before import.
vi.mock('server-only', () => ({}));
vi.mock('fs/promises', () => ({
  mkdir: vi.fn(async () => undefined),
  writeFile: vi.fn(async () => undefined),
  unlink: vi.fn(async () => undefined),
}));

const fs = await import('fs/promises');
const { saveCnicImages, readVerifiedImage } = await import('../../../lib/uploads.js');

const MB5 = 5 * 1024 * 1024; // 5,242,880 bytes (Q-06)
const TYPE_MSG = 'Upload JPG or PNG images up to 5 MB each.';
const CONTENT_MSG = 'The file is not a real JPG or PNG image.';

// Minimal real 1x1 PNG and JPEG headers; padded with zero bytes to an exact size.
const PNG_1x1 = Buffer.from(
  '89504e470d0a1a0a0000000d4948445200000001000000010806000000' +
  '1f15c4890000000d49444154789c6360000002000154a24f5d0000000049454e44ae426082', 'hex');
const JPEG_HEAD = Buffer.from('ffd8ffe000104a46494600010100000100010000ffd9', 'hex');
const GIF_HEAD = Buffer.from('474946383961010001000000002c00000000010001000002024401003b', 'hex');
const WEBP_HEAD = Buffer.concat([Buffer.from('RIFF'), Buffer.from([0x1a, 0, 0, 0]), Buffer.from('WEBPVP8 ')]);
const PDF_HEAD = Buffer.from('%PDF-1.4\n%\xe2\xe3\xcf\xd3\n', 'latin1');

function padTo(head, size) {
  const buf = Buffer.alloc(size);
  head.copy(buf, 0, 0, Math.min(head.length, size));
  return buf;
}
const file = (bytes, name, type) => new File([bytes], name, { type });
const png = (size = 200 * 1024, name = 'back.png') => file(padTo(PNG_1x1, size), name, 'image/png');
const jpg = (size = 200 * 1024, name = 'front.jpg') => file(padTo(JPEG_HEAD, size), name, 'image/jpeg');

beforeEach(() => vi.clearAllMocks());

test('sanity: fixture sizes are exact', () => {
  expect(png(MB5 - 1).size).toBe(5242879);
  expect(png(MB5).size).toBe(5242880);
  expect(png(MB5 + 1).size).toBe(5242881);
});

describe('M3 CNIC images · EP', () => {
  test('TC-M3-56: GIF front (image/gif, 10 KB) with valid PNG back is rejected with the type/size message', async () => {
    const front = file(padTo(GIF_HEAD, 10 * 1024), 'front.gif', 'image/gif');
    await expect(saveCnicImages('u1', front, png())).rejects.toThrow(TYPE_MSG);
    expect(fs.writeFile).not.toHaveBeenCalled();
  });
  test('TC-M3-57: PDF front (application/pdf, 50 KB) with valid PNG back is rejected with the type/size message', async () => {
    const front = file(padTo(PDF_HEAD, 50 * 1024), 'front.pdf', 'application/pdf');
    await expect(saveCnicImages('u1', front, png())).rejects.toThrow(TYPE_MSG);
    expect(fs.writeFile).not.toHaveBeenCalled();
  });
  test('TC-M3-58: real JPG front and real PNG back of 200 KB are accepted', async () => {
    const paths = await saveCnicImages('u1', jpg(), png());
    expect(paths.front).toMatch(/^u1\/front-\d+\.jpg$/);
    expect(paths.back).toMatch(/^u1\/back-\d+\.png$/);
    expect(fs.writeFile).toHaveBeenCalledTimes(2);
  });
  test('TC-M3-63: text file renamed cnic.jpg (image/jpeg) is rejected with the content message', async () => {
    const front = file(Buffer.from('This is plain text, not an image at all.'), 'cnic.jpg', 'image/jpeg');
    await expect(saveCnicImages('u1', front, png())).rejects.toThrow(CONTENT_MSG);
    expect(fs.writeFile).not.toHaveBeenCalled();
  });
});

describe('M3 CNIC images · BVA (pending Q-06: 5 MB = 5,242,880 bytes)', () => {
  test('TC-M3-59: real PNG front of 5 MB minus 1 byte is accepted', async () => {
    await expect(readVerifiedImage(png(MB5 - 1, 'front.png'))).resolves.toMatchObject({ extension: 'png' });
  });
  test('TC-M3-60: real PNG front of exactly 5 MB is accepted', async () => {
    await expect(readVerifiedImage(png(MB5, 'front.png'))).resolves.toMatchObject({ extension: 'png' });
  });
  test('TC-M3-61: real PNG front of 5 MB plus 1 byte is rejected with the type/size message', async () => {
    await expect(readVerifiedImage(png(MB5 + 1, 'front.png'))).rejects.toThrow(TYPE_MSG);
  });
});

describe('M3 CNIC images · EG', () => {
  test('TC-M3-64: GIF renamed cnic.png (image/png) is rejected with the content message', async () => {
    const front = file(padTo(GIF_HEAD, 10 * 1024), 'cnic.png', 'image/png');
    await expect(saveCnicImages('u1', front, png())).rejects.toThrow(CONTENT_MSG);
    expect(fs.writeFile).not.toHaveBeenCalled();
  });
});

describe('M4 CNIC images · EP', () => {
  test('TC-M4-44: WEBP front (image/webp) with valid JPG back is rejected with the type/size message', async () => {
    const front = file(padTo(WEBP_HEAD, 20 * 1024), 'front.webp', 'image/webp');
    await expect(saveCnicImages('c1', front, jpg(200 * 1024, 'back.jpg'))).rejects.toThrow(TYPE_MSG);
    expect(fs.writeFile).not.toHaveBeenCalled();
  });
});

describe('M4 CNIC images · EG', () => {
  test('TC-M4-50: file with JPEG signature FF D8 FF followed by text (image/jpeg) is accepted', async () => {
    const front = file(Buffer.concat([Buffer.from([0xff, 0xd8, 0xff]), Buffer.from('just some text after the signature')]), 'front.jpg', 'image/jpeg');
    await expect(readVerifiedImage(front)).resolves.toMatchObject({ extension: 'jpg' });
  });
});
