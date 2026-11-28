import { fetchManagedRows, parseImagesField } from '@/lib/supabase/content';
import { normalizeImages } from '@/lib/supabase/records';

// Le direct vit dans une table dédiée : ni titre personnalisé, ni couverture,
// ni légende à saisir dans l'admin. Seules les photos comptent (4 maximum).
export const LIVE_TABLE = 'live_bilderfassung';
export const LIVE_SECTION_KEY = 'live_image';
export const MAX_LIVE_IMAGES = 4;
export const LIVE_DEFAULT_TITLE = 'Live Photo';
export const LIVE_DEFAULT_ALT = 'Aubin Simo - Bilderfassung Live Photo';
export const LIVE_DEFAULT_MINUTES = 15;
export const LIVE_ARCHIVE_LIMIT = 12;

// Date très lointaine utilisée pour un direct « permanent » : on évite ainsi
// d'écrire null qu'un cleanRow supprimerait silencieusement d'un UPDATE.
export const LIVE_PERMANENT_EXPIRES_AT = '9999-12-31T23:59:59.999Z';

export const LIVE_DURATION_OPTIONS = [
  { value: '15', label: '15 minutes' },
  { value: '60', label: '1 heure' },
  { value: '1440', label: '24 heures' },
  { value: '0', label: 'Permanent (jusqu’au prochain direct)' },
];

function timestamp(value) {
  const parsed = Date.parse(String(value || ''));
  return Number.isNaN(parsed) ? 0 : parsed;
}

function expiryTimestamp(row) {
  if (!row?.expires_at) return null;
  const parsed = Date.parse(String(row.expires_at));
  return Number.isNaN(parsed) ? null : parsed;
}

// Un direct est « en cours » tant qu'il n'a pas expiré. Les anciennes lignes
// sans expires_at restent permanentes (compatibilité avec la 1re version).
export function isCurrentLiveRow(row, now = Date.now()) {
  const expiry = expiryTimestamp(row);
  return expiry === null || expiry > now;
}

// Décode les images quelle que soit la forme stockée (tableau, JSON doublement
// encodé, ou simple URL) et garantit la limite de 4 photos.
export function parseLiveImages(row, title = LIVE_DEFAULT_TITLE) {
  const raw = row?.images ?? row?.photos ?? row?.image ?? row?.image_url ?? [];
  return normalizeImages(parseImagesField(raw), title || LIVE_DEFAULT_TITLE).slice(
    0,
    MAX_LIVE_IMAGES
  );
}

export function countLiveImages(row) {
  const raw = row?.images ?? row?.photos ?? row?.image ?? row?.image_url ?? [];
  const decoded = parseImagesField(raw);
  return Array.isArray(decoded) ? decoded.length : decoded ? 1 : 0;
}

function mapLiveRow(row) {
  return {
    id: String(row.id || ''),
    slug: String(row.slug || ''),
    title: String(row.title || LIVE_DEFAULT_TITLE),
    images: parseLiveImages(row, row.title),
    alt: String(row.alt || LIVE_DEFAULT_ALT),
    createdAt: String(row.created_at || ''),
    updatedAt: String(row.updated_at || ''),
    expiresAt: String(row.expires_at || ''),
    displayMinutes: Number(row.display_minutes) || LIVE_DEFAULT_MINUTES,
  };
}

// Retourne le direct en cours, puis les directs précédents (historique).
// `images` et `updatedAt` restent exposés au niveau supérieur pour `/galerie`.
export async function getLivePhotos() {
  const rows = await fetchManagedRows(
    LIVE_TABLE,
    {},
    { column: 'created_at', ascending: false }
  );

  const now = Date.now();
  const withImages = rows.filter((row) => parseLiveImages(row).length > 0);

  const currentRow = withImages
    .filter((row) => isCurrentLiveRow(row, now))
    .sort(
      (a, b) =>
        timestamp(b.updated_at || b.created_at) -
        timestamp(a.updated_at || a.created_at)
    )[0];

  const archiveRows = withImages
    .filter((row) => !currentRow || String(row.id) !== String(currentRow.id))
    .slice(0, LIVE_ARCHIVE_LIMIT)
    .map(mapLiveRow);

  return {
    current: currentRow ? mapLiveRow(currentRow) : null,
    archive: archiveRows,
    images: currentRow ? parseLiveImages(currentRow, currentRow.title) : [],
    title: currentRow?.title || LIVE_DEFAULT_TITLE,
    alt: currentRow?.alt || LIVE_DEFAULT_ALT,
    updatedAt: currentRow?.updated_at || '',
    createdAt: currentRow?.created_at || '',
    expiresAt: currentRow?.expires_at || '',
  };
}
