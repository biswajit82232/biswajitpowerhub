const MAX_LONG_SIDE = 1600;
const TARGET_BYTES = 225 * 1024;
const HARD_LIMIT_BYTES = 450 * 1024;
const MIN_LONG_SIDE = 640;

export function getHandoverDimensions(width, height, maxLongSide = MAX_LONG_SIDE) {
  const sourceWidth = Number(width);
  const sourceHeight = Number(height);
  if (!(sourceWidth > 0) || !(sourceHeight > 0)) throw new Error('This image has invalid dimensions.');
  const scale = Math.min(1, maxLongSide / Math.max(sourceWidth, sourceHeight));
  return {
    width: Math.max(1, Math.round(sourceWidth * scale)),
    height: Math.max(1, Math.round(sourceHeight * scale)),
  };
}

function decodeWithImageElement(file) {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const image = new Image();
    image.onload = () => resolve({
      width: image.naturalWidth,
      height: image.naturalHeight,
      draw: (ctx, width, height) => ctx.drawImage(image, 0, 0, width, height),
      close: () => URL.revokeObjectURL(objectUrl),
    });
    image.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('This photo format is not supported by this browser. Choose a JPEG, PNG, or WebP image.'));
    };
    image.src = objectUrl;
  });
}

async function decode(file) {
  try {
    if (typeof createImageBitmap === 'function') {
      // from-image applies phone EXIF orientation before measuring or drawing.
      const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' });
      return {
        width: bitmap.width,
        height: bitmap.height,
        draw: (ctx, width, height) => ctx.drawImage(bitmap, 0, 0, width, height),
        close: () => bitmap.close?.(),
      };
    }
    return await decodeWithImageElement(file);
  } catch (error) {
    if (typeof createImageBitmap !== 'function') throw error;
    // The HTML image decoder also applies EXIF orientation in current browsers.
    try {
      return await decodeWithImageElement(file);
    } catch {
      throw new Error('This image could not be decoded. Choose a supported photo format.');
    }
  }
}

function canvasBlob(canvas, type, quality) {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => blob ? resolve(blob) : reject(new Error('Photo compression failed. Try a different image.')), type, quality);
  });
}

async function encodeAtSize(decoded, width, height, types, preserveAlpha) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d', { alpha: preserveAlpha });
  if (!context) throw new Error('This browser cannot prepare the photo for upload.');
  context.imageSmoothingEnabled = true;
  context.imageSmoothingQuality = 'high';
  decoded.draw(context, width, height);

  let best = null;
  for (const type of types) {
    for (const quality of [0.84, 0.76, 0.68, 0.60, 0.52]) {
      const blob = await canvasBlob(canvas, type, quality);
      // Some browsers silently return PNG when WebP is unsupported.
      if (blob.type !== type) break;
      if (!best || blob.size < best.blob.size) best = { blob, type, width, height };
      if (blob.size <= TARGET_BYTES) return { blob, type, width, height };
    }
  }
  return best;
}

/**
 * Compresses a customer handover in-browser. Never returns the original file:
 * unsupported/uncorruptible inputs are rejected instead of uploaded uncompressed.
 */
export async function compressHandoverImage(file, { types = ['image/webp', 'image/jpeg'], preserveAlpha = false } = {}) {
  if (!file || !String(file.type || '').startsWith('image/')) {
    throw new Error('Choose a photo file to continue.');
  }
  if (file.size > 20 * 1024 * 1024) {
    throw new Error('Choose a photo under 20 MB so it can be prepared on this device.');
  }

  const decoded = await decode(file);
  try {
    const initial = getHandoverDimensions(decoded.width, decoded.height);
    let width = initial.width;
    let height = initial.height;
    let best = null;
    // Always encode once, even when the original is already smaller than the
    // downscale floor. The floor only constrains subsequent resize attempts.
    while (true) {
      const encoded = await encodeAtSize(decoded, width, height, types, preserveAlpha);
      if (encoded && (!best || encoded.blob.size < best.blob.size)) best = encoded;
      if (encoded?.blob.size <= TARGET_BYTES) break;
      if (Math.max(width, height) <= MIN_LONG_SIDE) break;
      const ratio = Math.max(0.78, Math.min(0.9, Math.sqrt(TARGET_BYTES / Math.max(encoded?.blob.size || 1, 1))));
      const next = getHandoverDimensions(width, height, Math.max(MIN_LONG_SIDE, Math.floor(Math.max(width, height) * ratio)));
      if (next.width === width && next.height === height) break;
      ({ width, height } = next);
    }

    if (!best || best.blob.size > HARD_LIMIT_BYTES) {
      throw new Error('This photo stayed too large after compression. Choose a smaller image and try again.');
    }
    const extension = best.type === 'image/webp' ? 'webp' : 'jpg';
    const compressedFile = new File([best.blob], `customer-handover.${extension}`, { type: best.type });
    return {
      file: compressedFile,
      width: best.width,
      height: best.height,
      originalBytes: file.size,
      compressedBytes: best.blob.size,
      contentType: best.type,
    };
  } finally {
    decoded.close?.();
  }
}

export function readFileAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Could not prepare a local draft preview.'));
    reader.readAsDataURL(file);
  });
}

export function dataUrlToFile(dataUrl, filename = 'customer-handover') {
  const [header, body] = String(dataUrl).split(',');
  const type = header?.match(/^data:([^;]+)/)?.[1];
  if (!type || !body) throw new Error('The saved draft photo is unavailable. Select it again.');
  const binary = atob(body);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
  const extension = type === 'image/webp' ? 'webp' : 'jpg';
  return new File([bytes], `${filename}.${extension}`, { type });
}
