'use client';

import { useEffect, useRef, useState } from 'react';
import { REVIEW_PHOTO_MAX_COUNT } from '@/lib/constants';
import { shrinkPhoto } from './shrink-photo';

type Photo = { key: string; file: File; preview: string };

// ─── Photos choisies ───

/** Liste des photos à joindre : ajouter, retirer, erreur. À appeler dans le formulaire. */
export function usePhotos() {
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [preparing, setPreparing] = useState(false);

  // Formulaire fermé → on libère la mémoire des aperçus.
  const latest = useRef(photos);
  latest.current = photos;
  useEffect(() => () => latest.current.forEach((photo) => URL.revokeObjectURL(photo.preview)), []);

  async function add(files: File[]) {
    if (files.length === 0) return;
    const room = REVIEW_PHOTO_MAX_COUNT - photos.length;
    setError(files.length > room ? `Vous pouvez joindre ${REVIEW_PHOTO_MAX_COUNT} photos au maximum.` : null);
    setPreparing(true);

    const added: Photo[] = [];
    for (const original of files.slice(0, room)) {
      try {
        const file = await shrinkPhoto(original);
        added.push({ key: crypto.randomUUID(), file, preview: URL.createObjectURL(file) });
      } catch {
        setError(`« ${original.name} » n’a pas pu être lue. Essayez avec une image JPEG ou PNG.`);
      }
    }
    setPhotos((current) => [...current, ...added].slice(0, REVIEW_PHOTO_MAX_COUNT));
    setPreparing(false);
  }

  function remove(key: string) {
    setPhotos((current) => {
      current.filter((photo) => photo.key === key).forEach((photo) => URL.revokeObjectURL(photo.preview));
      return current.filter((photo) => photo.key !== key);
    });
    setError(null);
  }

  return { photos, error, preparing, add, remove };
}

// ─── Affichage ───

/** Vignettes des photos choisies + bouton « Ajouter des photos ». `id` = début des identifiants HTML. */
export function PhotoPicker({
  id,
  photos,
  error,
  preparing,
  add,
  remove,
}: ReturnType<typeof usePhotos> & { id: string }) {
  return (
    <div>
      <p className="label" id={`${id}-titre`}>
        Photos ou captures d’écran <span className="text-ink-soft font-normal">(facultatif)</span>
      </p>
      <p className="hint" id={`${id}-aide`}>
        Jusqu’à {REVIEW_PHOTO_MAX_COUNT} images : l’imprimante qui remarche, l’écran réparé… Vérifiez qu’aucune
        information personnelle n’y apparaît (adresse, mot de passe, numéro de compte).
      </p>

      {photos.length > 0 && (
        <ul className="mb-3 flex flex-wrap gap-3" aria-labelledby={`${id}-titre`}>
          {photos.map((photo, index) => (
            <li key={photo.key} className="relative">
              <img
                src={photo.preview}
                alt={`Photo ${index + 1} à joindre`}
                className="border-line h-24 w-24 rounded-xl border-2 object-cover"
              />
              <button
                type="button"
                onClick={() => remove(photo.key)}
                aria-label={`Retirer la photo ${index + 1}`}
                className="bg-ink absolute -top-2 -right-2 flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border-2 border-white font-bold text-white"
              >
                ✕
              </button>
            </li>
          ))}
        </ul>
      )}

      {photos.length < REVIEW_PHOTO_MAX_COUNT && (
        <label className="btn btn-secondary has-focus-visible:outline-ink has-focus-visible:outline-3">
          {/* Pas de `name` : l'image d'origine ne part jamais, seulement la version réduite. */}
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp,image/heic,image/heif"
            multiple
            onChange={(event) => {
              const files = Array.from(event.target.files ?? []);
              event.target.value = '';
              add(files);
            }}
            disabled={preparing}
            aria-describedby={`${id}-aide`}
            className="sr-only"
          />
          <span aria-hidden="true">📷</span>
          {preparing ? 'Préparation…' : photos.length > 0 ? 'Ajouter une autre photo' : 'Ajouter des photos'}
        </label>
      )}
      {error && (
        <p className="field-error" role="alert">
          <span aria-hidden="true">⚠</span>
          <span>{error}</span>
        </p>
      )}
    </div>
  );
}
