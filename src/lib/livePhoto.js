import { fetchManagedRows, parseImagesField } from '@/lib/supabase/content';
import { normalizeImages } from '@/lib/supabase/records';

// Le direct vit dans une table dédiée : ni titre personnalisé, ni couverture,
// ni légende à saisir dans l'admin. Seules les photos comptent (4 maximum).
export const LIVE_TABLE = 'live_bilderfassung';
export const LIVE_SECTION_KEY = 'live_image';
export const MAX_LIVE_IMAGES = 4;
export const LIVE_DEFAULT_TITLE = 'Live Photo';
export const LIVE_DEFAULT_ALT = 'Aubin Simo - Bilderfassung Live Photo';

function timestamp(value) {
  const parsed = Date.parse(String(value || ''));
  return Number.isNaN(parsed) ? 0 : parsed;
}

// Décode les images quelle que soit la forme stockée (tableau, JSON doublement
// encodé, ou simple URL) et garantit la limite de 4 photos.
export function parseLiveImages(row, title = LIVE_DEFAULT_TITLE) {
  const raw =
    row?.images ?? row?.photos ?? row?.image ?? row?.image_url ?? [];
  return normalizeImages(parseImagesField(raw), title || LIVE_DEFAULT_TITLE).slice(
    0,
    MAX_LIVE_IMAGES
  );
}

export function countLiveImages(row) {
  const raw =
    row?.images ?? row?.photos ?? row?.image ?? row?.image_url ?? [];
  const decoded = parseImagesField(raw);
  return Array.isArray(decoded) ? decoded.length : decoded ? 1 : 0;
}

// Retourne le direct le plus récemment mis à jour. Les anciens directs restent
// en base (historique), mais un seul est affiché sur l'accueil.
export async function getLivePhotos() {
  const rows = await fetchManagedRows(
    LIVE_TABLE,
    {},
    { column: 'created_at', ascending: false }
  );

  const published = rows
    .filter((row) => parseLiveImages(row).length > 0)
    .sort(
      (a, b) =>
        timestamp(b.updated_at || b.created_at) -
        timestamp(a.updated_at || a.created_at)
    )[0];

  if (!published) {
    return {
      id: '',
      slug: '',
      title: LIVE_DEFAULT_TITLE,
      images: [],
      alt: LIVE_DEFAULT_ALT,
      updatedAt: '',
      createdAt: '',
    };
  }

  return {
    id: String(published.id || ''),
    slug: String(published.slug || ''),
    title: String(published.title || LIVE_DEFAULT_TITLE),
    images: parseLiveImages(published, published.title),
    alt: String(published.alt || LIVE_DEFAULT_ALT),
    updatedAt: String(published.updated_at || ''),
    createdAt: String(published.created_at || ''),
  };
}
