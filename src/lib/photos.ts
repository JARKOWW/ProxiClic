// Photos jointes aux avis : contrôle, puis nettoyage des infos cachées (position GPS, appareil…).
import { REVIEW_PHOTO_MAX_BYTES, REVIEW_PHOTO_MAX_COUNT } from './constants';

type Photo = { mime: string; data: Buffer };

/** Photos du formulaire, contrôlées et nettoyées, ou l'erreur à afficher. */
export async function readPhotos(formData: FormData): Promise<{ photos: Photo[] } | { error: string }> {
  const files = formData.getAll('photos').filter((value): value is File => typeof value !== 'string' && value.size > 0);
  if (files.length > REVIEW_PHOTO_MAX_COUNT) {
    return { error: `Vous pouvez joindre ${REVIEW_PHOTO_MAX_COUNT} photos au maximum.` };
  }

  const photos: Photo[] = [];
  for (const file of files) {
    if (file.size > REVIEW_PHOTO_MAX_BYTES) {
      return { error: 'Une des photos est trop lourde. Réessayez avec une autre image.' };
    }
    // Le navigateur envoie toujours du JPEG. Autre chose = envoi bricolé → refusé.
    const bytes = Buffer.from(await file.arrayBuffer());
    const data = isJpeg(bytes) ? stripJpegMetadata(bytes) : null;
    if (!data) return { error: 'Cette photo n’a pas pu être lue. Réessayez avec une autre image.' };
    photos.push({ mime: 'image/jpeg', data });
  }
  return { photos };
}

/** Vrai JPEG ? On regarde les premiers octets : le type annoncé peut mentir. */
const isJpeg = (bytes: Uint8Array) => bytes.length >= 12 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;

// ─── Nettoyage d'un JPEG ───

// Un JPEG = une suite de blocs. Chaque bloc : 0xFF, son type (1 octet), sa taille (2 octets), son contenu.
const START_OF_IMAGE_DATA = 0xda;
const END_OF_IMAGE = 0xd9;
const COMMENT = 0xfe;
/** Blocs « APP » à garder : JFIF, couleurs, Adobe. Les autres (EXIF, GPS…) partent. */
const KEPT_APP_BLOCKS = [0xe0, 0xe2, 0xee];

const isAppBlock = (type: number) => type >= 0xe0 && type <= 0xef;
const hasNoContent = (type: number) => type === 0x01 || (type >= 0xd0 && type <= 0xd7);

/** Recopie l'image sans ses infos cachées. Fichier abîmé → null. */
function stripJpegMetadata(bytes: Uint8Array): Buffer | null {
  const kept: Uint8Array[] = [bytes.subarray(0, 2)];
  let pos = 2;

  while (pos < bytes.length) {
    if (bytes[pos] !== 0xff) return null;
    // Des 0xFF en trop peuvent traîner avant le type : on les saute.
    while (bytes[pos + 1] === 0xff && pos + 2 < bytes.length) pos += 1;
    const type = bytes[pos + 1];

    // L'image commence : plus rien à nettoyer, on garde tout le reste.
    if (type === START_OF_IMAGE_DATA || type === END_OF_IMAGE) {
      kept.push(bytes.subarray(pos));
      return Buffer.concat(kept);
    }
    if (hasNoContent(type)) {
      kept.push(bytes.subarray(pos, pos + 2));
      pos += 2;
      continue;
    }

    // Bloc normal : on lit sa taille, on le garde ou on le jette.
    if (pos + 4 > bytes.length) return null;
    const end = pos + 2 + ((bytes[pos + 2] << 8) | bytes[pos + 3]);
    if (end > bytes.length) return null;
    const hiddenInfo = type === COMMENT || (isAppBlock(type) && !KEPT_APP_BLOCKS.includes(type));
    if (!hiddenInfo) kept.push(bytes.subarray(pos, end));
    pos = end;
  }
  return null;
}
