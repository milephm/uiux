// Shrinks a picked image to the two sizes the app uses (same as scripts/fetch-photos.ts):
// a thumb of at most 240 px (quality 0.55) and a large image of at most 800 px, as WebP when the
// browser can encode it and JPEG otherwise.

export const THUMB_PX = 240;
export const LARGE_PX = 800;
const LARGE_TARGET_BYTES = 120_000;

export interface Resized { blob: Blob; width: number; height: number }

function toBlob(canvas: HTMLCanvasElement, type: string, quality: number): Promise<Blob | null> {
  return new Promise((resolve) => { canvas.toBlob(resolve, type, quality); });
}

async function render(bitmap: ImageBitmap, maxSide: number, qualities: number[], limit: number): Promise<Resized> {
  const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
  const width = Math.max(1, Math.round(bitmap.width * scale));
  const height = Math.max(1, Math.round(bitmap.height * scale));
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('canvas');
  ctx.drawImage(bitmap, 0, 0, width, height);
  let blob: Blob | null = null;
  for (const q of qualities) {
    let b = await toBlob(canvas, 'image/webp', q);
    if (!b || b.type !== 'image/webp') b = await toBlob(canvas, 'image/jpeg', q); // no WebP encoder here
    if (!b) throw new Error('encode');
    blob = b;
    if (b.size <= limit) break;
  }
  if (!blob) throw new Error('encode');
  return { blob, width, height };
}

/** Throws when the file is not an image the browser can read. */
export async function resizePhoto(file: Blob): Promise<{ thumb: Resized; large: Resized }> {
  const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' });
  try {
    const thumb = await render(bitmap, THUMB_PX, [0.55, 0.4], 50_000);
    const large = await render(bitmap, LARGE_PX, [0.76, 0.68, 0.6, 0.52, 0.44, 0.36, 0.28], LARGE_TARGET_BYTES);
    return { thumb, large };
  } finally {
    bitmap.close();
  }
}
