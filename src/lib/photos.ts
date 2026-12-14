import { REVIEW_PHOTO_MAX_BYTES, REVIEW_PHOTO_MAX_COUNT, REVIEW_TAGS, type ReviewTag } from './constants';

export type PhotoMime = 'image/jpeg' | 'image/png' | 'image/webp';

/** Reconnaît le format réel d'une image à ses premiers octets (le type annoncé par le navigateur n'est pas fiable). */
export function sniffImage(bytes: Uint8Array): PhotoMime | null {
  if (bytes.length < 12) return null;
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return 'image/jpeg';
  const png = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
  if (png.every((byte, i) => bytes[i] === byte)) return 'image/png';
  const ascii = (from: number, to: number) => String.fromCharCode(...bytes.subarray(from, to));
  if (ascii(0, 4) === 'RIFF' && ascii(8, 12) === 'WEBP') return 'image/webp';
  return null;
}

export type ParsedPhoto = { mime: PhotoMime; data: Buffer };

/** Segments JPEG conservés : APP0 (JFIF), APP2 (profil de couleurs) et APP14 (Adobe, utile au décodage). */
const KEPT_APP_SEGMENTS = new Set([0xe0, 0xe2, 0xee]);

/**
 * Retire d'un JPEG les métadonnées (EXIF avec la position GPS, XMP, IPTC, commentaires), sans toucher à l'image.
 * Le navigateur le fait déjà en réduisant la photo ; ce contrôle protège aussi des envois faits sans le formulaire.
 * Renvoie null si le fichier est mal formé.
 */
export function stripJpegMetadata(bytes: Uint8Array): Buffer | null {
  if (bytes.length < 4 || bytes[0] !== 0xff || bytes[1] !== 0xd8) return null;
  const parts: Uint8Array[] = [bytes.subarray(0, 2)];
  let pos = 2;
  while (pos < bytes.length) {
    if (bytes[pos] !== 0xff) return null;
    let marker = bytes[pos + 1];
    // Octets de remplissage 0xFF éventuels avant le marqueur.
    while (marker === 0xff && pos + 2 < bytes.length) {
      pos += 1;
      marker = bytes[pos + 1];
    }
    if (marker === 0xda || marker === 0xd9) {
      // Début des données de l'image (ou fin) : le reste est recopié tel quel.
      parts.push(bytes.subarray(pos));
      return Buffer.concat(parts);
    }
    if (marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) {
      parts.push(bytes.subarray(pos, pos + 2));
      pos += 2;
      continue;
    }
    if (pos + 4 > bytes.length) return null;
    const end = pos + 2 + ((bytes[pos + 2] << 8) | bytes[pos + 3]);
    if (end > bytes.length) return null;
    const isMetadata = (marker >= 0xe0 && marker <= 0xef && !KEPT_APP_SEGMENTS.has(marker)) || marker === 0xfe;
    if (!isMetadata) parts.push(bytes.subarray(pos, end));
    pos = end;
  }
  return null;
}

/** Lit et contrôle les photos d'un formulaire : nombre, poids et format réel. */
export async function readPhotos(formData: FormData, field = 'photos'): Promise<{ photos: ParsedPhoto[] } | { error: string }> {
  const files = formData.getAll(field).filter((value): value is File => typeof value !== 'string' && value.size > 0);
  if (files.length > REVIEW_PHOTO_MAX_COUNT) {
    return { error: `Vous pouvez joindre ${REVIEW_PHOTO_MAX_COUNT} photos au maximum.` };
  }

  const photos: ParsedPhoto[] = [];
  for (const file of files) {
    if (file.size > REVIEW_PHOTO_MAX_BYTES) return { error: 'Une des photos est trop lourde. Réessayez avec une autre image.' };
    const raw = Buffer.from(await file.arrayBuffer());
    // Le formulaire convertit toujours les photos en JPEG : les autres formats ne sont plus acceptés,
    // ce qui garantit que les métadonnées ont pu être retirées.
    const data = sniffImage(raw) === 'image/jpeg' ? stripJpegMetadata(raw) : null;
    if (!data) return { error: 'Cette photo n’a pas pu être lue. Réessayez avec une autre image.' };
    photos.push({ mime: 'image/jpeg', data });
  }
  return { photos };
}

/** Adresse publique d'une photo d'avis. */
export const photoUrl = (id: number) => `/api/photos/${id}`;

/** Transforme la colonne `tags` (clés séparées par des virgules) en liste de compliments connus. */
export function parseTags(tags: string | null | undefined): ReviewTag[] {
  if (!tags) return [];
  return tags.split(',').filter((tag): tag is ReviewTag => tag in REVIEW_TAGS);
}
