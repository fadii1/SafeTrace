// Re-encodes a user-selected photo to a fresh JPEG in the browser.
// Drawing to a canvas and exporting drops all EXIF data (GPS location, camera
// serial, timestamps) before anything leaves the device. The server strips
// metadata again as a second layer.

export const MAX_EVIDENCE_PHOTOS = 3;
const MAX_INPUT_BYTES = 15 * 1024 * 1024;
const MAX_OUTPUT_BYTES = 1024 * 1024; // must match MAX_EVIDENCE_BYTES in src/server/evidence.ts
const MAX_DIMENSION = 1600;

export interface PreparedEvidence {
  id: string;
  previewUrl: string;
  dataBase64: string;
  sizeBytes: number;
}

function canvasToJpeg(canvas: HTMLCanvasElement, quality: number): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error('Could not process this photo.'))),
      'image/jpeg',
      quality
    );
  });
}

async function blobToBase64(blob: Blob): Promise<string> {
  const buf = new Uint8Array(await blob.arrayBuffer());
  let binary = '';
  for (let i = 0; i < buf.length; i += 0x8000) {
    binary += String.fromCharCode(...buf.subarray(i, i + 0x8000));
  }
  return btoa(binary);
}

export async function prepareEvidencePhoto(file: File): Promise<PreparedEvidence> {
  if (!file.type.startsWith('image/')) {
    throw new Error(`"${file.name}" is not an image.`);
  }
  if (file.size > MAX_INPUT_BYTES) {
    throw new Error(`"${file.name}" is larger than 15 MB.`);
  }

  let bitmap: ImageBitmap;
  try {
    // 'from-image' applies the EXIF rotation before the metadata is discarded
    bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' });
  } catch {
    throw new Error(`"${file.name}" could not be read. Try a JPEG or PNG photo.`);
  }

  const scale = Math.min(1, MAX_DIMENSION / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Your browser cannot process photos.');
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();

  let blob = await canvasToJpeg(canvas, 0.82);
  for (const quality of [0.7, 0.55, 0.4]) {
    if (blob.size <= MAX_OUTPUT_BYTES) break;
    blob = await canvasToJpeg(canvas, quality);
  }
  if (blob.size > MAX_OUTPUT_BYTES) {
    throw new Error(`"${file.name}" is still too large after compression.`);
  }

  return {
    id: crypto.randomUUID(),
    previewUrl: URL.createObjectURL(blob),
    dataBase64: await blobToBase64(blob),
    sizeBytes: blob.size,
  };
}
