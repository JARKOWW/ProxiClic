import { REVIEW_PHOTO_MAX_BYTES, REVIEW_PHOTO_MAX_SIDE } from '@/lib/constants';

/**
 * Réduit une photo dans le navigateur, avant l'envoi : 5 Mo → quelques centaines de Ko, en JPEG.
 * Au passage, le lieu et l'appareil notés dans la photo disparaissent.
 */
export async function shrinkPhoto(file: File): Promise<File> {
  const url = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.src = url;
    await image.decode();

    // Trop lourd ? On baisse la qualité, puis la taille, et on recommence.
    let scale = Math.min(1, REVIEW_PHOTO_MAX_SIDE / Math.max(image.naturalWidth, image.naturalHeight));
    for (let attempt = 0; attempt < 4; attempt += 1) {
      const canvas = drawScaled(image, scale);
      if (!canvas) break;
      for (const quality of [0.82, 0.68, 0.5]) {
        const blob = await toJpeg(canvas, quality);
        if (blob && blob.size <= REVIEW_PHOTO_MAX_BYTES) {
          return new File([blob], 'photo.jpg', { type: 'image/jpeg' });
        }
      }
      scale *= 0.7;
    }
    throw new Error('too-large');
  } finally {
    URL.revokeObjectURL(url);
  }
}

/** Redessine l'image à la bonne taille. */
function drawScaled(image: HTMLImageElement, scale: number): HTMLCanvasElement | null {
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
  canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
  const context = canvas.getContext('2d');
  if (!context) return null;
  // Fond blanc : sinon les zones transparentes d'un PNG deviennent noires.
  context.fillStyle = '#fff';
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(image, 0, 0, canvas.width, canvas.height);
  return canvas;
}

const toJpeg = (canvas: HTMLCanvasElement, quality: number) =>
  new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', quality));
