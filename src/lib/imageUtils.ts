/**
 * Compresses an uploaded image in the browser to a compact JPEG data URL
 * so images can be saved directly without requiring external paid storage.
 */
export async function compressImageToDataUrl(
  file: File,
  options: { maxDimension?: number; maxChars?: number; quality?: number } = {}
): Promise<string> {
  const maxDimension = options.maxDimension ?? 720;
  const maxChars = options.maxChars ?? 300000;
  let quality = options.quality ?? 0.78;

  if (!file.type.startsWith('image/')) {
    throw new Error('Please choose a valid image file.');
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Could not read image.'));
      el.src = objectUrl;
    });

    const scale = Math.min(1, maxDimension / Math.max(img.width, img.height, 1));
    const width = Math.max(1, Math.round(img.width * scale));
    const height = Math.max(1, Math.round(img.height * scale));

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Could not process image.');

    // White background so transparent PNGs (like QR codes) stay readable
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, width, height);
    ctx.drawImage(img, 0, 0, width, height);

    let dataUrl = canvas.toDataURL('image/jpeg', quality);
    while (dataUrl.length > maxChars && quality > 0.35) {
      quality -= 0.1;
      dataUrl = canvas.toDataURL('image/jpeg', quality);
    }

    if (dataUrl.length > maxChars) {
      const smaller = document.createElement('canvas');
      smaller.width = Math.max(1, Math.round(width * 0.65));
      smaller.height = Math.max(1, Math.round(height * 0.65));
      const sctx = smaller.getContext('2d');
      if (sctx) {
        sctx.fillStyle = '#ffffff';
        sctx.fillRect(0, 0, smaller.width, smaller.height);
        sctx.drawImage(canvas, 0, 0, smaller.width, smaller.height);
        dataUrl = smaller.toDataURL('image/jpeg', 0.6);
      }
    }

    if (dataUrl.length > maxChars) {
      throw new Error('Image is too large. Please pick a smaller image.');
    }

    return dataUrl;
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}
