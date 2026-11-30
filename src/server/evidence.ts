// Server-side validation for anonymous evidence photos.
// The browser re-encodes every photo to JPEG before upload (which drops EXIF/GPS),
// but the server does not trust that: it only accepts real JPEG bytes and strips
// every metadata segment (APP1–APP15, comments) again before encrypting.

export const MAX_EVIDENCE_FILES = 3;
// 1 MB per photo after re-encoding. 3 photos (~4.1 MB as base64 JSON) stay under
// Vercel's 4.5 MB function request body limit.
export const MAX_EVIDENCE_BYTES = 1024 * 1024;
const MAX_BASE64_LENGTH = Math.ceil(MAX_EVIDENCE_BYTES / 3) * 4 + 4;

export class EvidenceValidationError extends Error {}

function isJpeg(buf: Buffer): boolean {
  return buf.length > 4 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
}

/** Removes APP1–APP15 (EXIF, XMP, ICC, maker notes) and COM segments from a JPEG. */
export function stripJpegMetadata(buf: Buffer): Buffer {
  if (!isJpeg(buf)) throw new EvidenceValidationError('Evidence must be a JPEG image.');

  const kept: Buffer[] = [buf.subarray(0, 2)]; // SOI
  let offset = 2;

  while (offset < buf.length) {
    if (buf[offset] !== 0xff) {
      throw new EvidenceValidationError('Evidence image is corrupted.');
    }
    const marker = buf[offset + 1];

    // Standalone markers without a length field
    if (marker === 0xd8 || marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) {
      kept.push(buf.subarray(offset, offset + 2));
      offset += 2;
      continue;
    }
    if (marker === 0xd9) {
      kept.push(buf.subarray(offset, offset + 2));
      break;
    }

    if (offset + 4 > buf.length) {
      throw new EvidenceValidationError('Evidence image is corrupted.');
    }
    const segmentLength = buf.readUInt16BE(offset + 2);
    const segmentEnd = offset + 2 + segmentLength;
    if (segmentLength < 2 || segmentEnd > buf.length) {
      throw new EvidenceValidationError('Evidence image is corrupted.');
    }

    // Start of Scan: the remainder is compressed image data
    if (marker === 0xda) {
      kept.push(buf.subarray(offset));
      break;
    }

    const isMetadata = (marker >= 0xe1 && marker <= 0xef) || marker === 0xfe;
    if (!isMetadata) kept.push(buf.subarray(offset, segmentEnd));
    offset = segmentEnd;
  }

  return Buffer.concat(kept);
}

/** Parses the `evidence` field of a report submission into clean JPEG buffers. */
export function parseEvidencePayload(raw: unknown): Buffer[] {
  if (raw === undefined || raw === null) return [];
  if (!Array.isArray(raw)) throw new EvidenceValidationError('Invalid evidence payload.');
  if (raw.length > MAX_EVIDENCE_FILES) {
    throw new EvidenceValidationError(`You can attach up to ${MAX_EVIDENCE_FILES} photos.`);
  }

  return raw.map((item) => {
    const data =
      item && typeof item === 'object' && 'dataBase64' in item
        ? (item as { dataBase64: unknown }).dataBase64
        : undefined;
    if (typeof data !== 'string' || data.length === 0 || data.length > MAX_BASE64_LENGTH) {
      throw new EvidenceValidationError('Each photo must be 1 MB or smaller.');
    }
    if (!/^[A-Za-z0-9+/]+={0,2}$/.test(data)) {
      throw new EvidenceValidationError('Invalid evidence encoding.');
    }
    const buf = Buffer.from(data, 'base64');
    if (buf.length > MAX_EVIDENCE_BYTES) {
      throw new EvidenceValidationError('Each photo must be 1 MB or smaller.');
    }
    return stripJpegMetadata(buf);
  });
}
