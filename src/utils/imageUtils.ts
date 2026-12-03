/**
 * Utilities for image manipulation, cropping, resizing and compression.
 */

export function processProfilePhoto(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read image file'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Failed to parse image'));
      img.onload = () => {
        const canvas = document.createElement('canvas');
        // Find square bounding box for center crop
        const minDimension = Math.min(img.width, img.height);
        const targetSize = Math.min(minDimension, 512);
        canvas.width = targetSize;
        canvas.height = targetSize;

        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Could not create canvas 2D context'));
          return;
        }

        const sx = (img.width - minDimension) / 2;
        const sy = (img.height - minDimension) / 2;

        ctx.drawImage(img, sx, sy, minDimension, minDimension, 0, 0, targetSize, targetSize);
        // Compress to JPEG with 0.85 quality
        const jpegDataUrl = canvas.toDataURL('image/jpeg', 0.85);
        resolve(jpegDataUrl);
      };
      img.src = reader.result as string;
    };
    reader.readAsDataURL(file);
  });
}

export interface CompressImageOptions {
  maxWidth?: number;
  quality?: number;
  maxBytes?: number;
}

function estimateDataUrlBytes(dataUrl: string): number {
  const commaIdx = dataUrl.indexOf(',');
  const base64 = commaIdx >= 0 ? dataUrl.slice(commaIdx + 1) : dataUrl;
  return Math.ceil((base64.length * 3) / 4);
}

function readAsDataUrl(input: File | Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read image file'));
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Unexpected image read result'));
      }
    };
    reader.readAsDataURL(input);
  });
}

/**
 * Resize and compress a File, Blob, or data URL image to stay safely below
 * Firestore's 1 MiB document limit and localStorage's ~5 MB quota (~250 KB target).
 *
 * TODO(firebase-storage): When Firebase Storage is enabled for this project,
 * upload the compressed Blob to `users/{uid}/media/{id}.jpg` and return the
 * download URL here instead of storing an inline data URL in Firestore.
 */
export async function compressImageDataUrl(
  input: File | Blob | string,
  options: CompressImageOptions = {}
): Promise<string> {
  const maxWidth = options.maxWidth ?? 1200;
  const initialQuality = options.quality ?? 0.78;
  const maxBytes = options.maxBytes ?? 250 * 1024;

  // Non-data remote URLs pass through unchanged
  if (typeof input === 'string' && !input.startsWith('data:image/')) {
    return input;
  }

  const sourceDataUrl =
    typeof input === 'string' ? input : await readAsDataUrl(input);

  // If already well under target size and no canvas available (e.g. non-DOM env), return as-is
  if (typeof document === 'undefined' || typeof Image === 'undefined') {
    return sourceDataUrl;
  }

  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onerror = () => reject(new Error('Failed to decode image for compression'));
    img.onload = () => {
      const scale = img.width > maxWidth ? maxWidth / img.width : 1;
      const targetWidth = Math.max(1, Math.round(img.width * scale));
      const targetHeight = Math.max(1, Math.round(img.height * scale));

      const canvas = document.createElement('canvas');
      canvas.width = targetWidth;
      canvas.height = targetHeight;

      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve(sourceDataUrl);
        return;
      }

      ctx.drawImage(img, 0, 0, targetWidth, targetHeight);

      let quality = initialQuality;
      let output = canvas.toDataURL('image/jpeg', quality);

      // Step down quality if needed to stay under ~250 KB target
      while (estimateDataUrlBytes(output) > maxBytes && quality > 0.35) {
        quality = Number((quality - 0.1).toFixed(2));
        output = canvas.toDataURL('image/jpeg', quality);
      }

      // If still over budget on huge aspect ratios, downscale dimensions once more
      if (estimateDataUrlBytes(output) > maxBytes && targetWidth > 640) {
        const downscale = 640 / targetWidth;
        canvas.width = Math.max(1, Math.round(targetWidth * downscale));
        canvas.height = Math.max(1, Math.round(targetHeight * downscale));
        const ctx2 = canvas.getContext('2d');
        if (ctx2) {
          ctx2.drawImage(img, 0, 0, canvas.width, canvas.height);
          output = canvas.toDataURL('image/jpeg', 0.65);
        }
      }

      resolve(output);
    };
    img.src = sourceDataUrl;
  });
}
