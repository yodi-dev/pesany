/**
 * Resize and compress an image File in the browser to WebP (max 800px)
 * to save Cloudflare R2 storage and mobile bandwidth.
 */
export async function compressImageToWebP(file, maxSize = 800, quality = 0.82) {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, maxSize / Math.max(bitmap.width, bitmap.height));
  const width = Math.max(1, Math.round(bitmap.width * scale));
  const height = Math.max(1, Math.round(bitmap.height * scale));

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  ctx.drawImage(bitmap, 0, 0, width, height);
  bitmap.close?.();

  const blob = await new Promise((resolve) => {
    canvas.toBlob(
      (b) => {
        if (b) return resolve(b);
        canvas.toBlob((jpg) => resolve(jpg), 'image/jpeg', quality);
      },
      'image/webp',
      quality
    );
  });

  if (!blob) {
    throw new Error('Gagal memproses gambar.');
  }

  return new File([blob], 'menu-photo.webp', { type: blob.type || 'image/webp' });
}

export function fileToDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Gagal membaca file gambar.'));
    reader.readAsDataURL(file);
  });
}
