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

const LIVE_DURATION_VALUES = LIVE_DURATION_OPTIONS.map((option) =>
  Number(option.value)
);

// Repli pour une table non migrée : la durée est encodée dans le slug
// (`live-photo-15`, `live-photo-0`, etc.). `uniqueSlug` peut ajouter -2, -3…
export function liveMinutesFromSlug(slug) {
  const match = String(slug || '').match(/^live-photo-(\d+)(?:-\d+)?$/i);
  if (!match) return null;
  const minutes = Number(match[1]);
  return LIVE_DURATION_VALUES.includes(minutes) ? minutes : null;
}

function timestamp(value) {
  const parsed = Date.parse(String(value || ''));
  return Number.isNaN(parsed) ? 0 : parsed;
}

function resolveLiveMinutes(row) {
  const stored = Number(row?.display_minutes);
  if (LIVE_DURATION_VALUES.includes(stored)) return stored;
  const encoded = liveMinutesFromSlug(row?.slug);
  if (encoded !== null) return encoded;
  // Ancienne ligne sans métadonnée : pas d'expiration => permanente.
  return row?.expires_at ? LIVE_DEFAULT_MINUTES : 0;
}

// L'expiration vient de la colonne dédiée quand elle existe. Sinon, on la
// recalcule depuis updated_at et la durée encodée dans le slug. Une ligne très
// ancienne sans aucune métadonnée reste permanente (1re version de la table).
function resolveLiveExpiry(row) {
  if (row?.expires_at) return String(row.expires_at);
  const minutes = liveMinutesFromSlug(row?.slug);
  if (minutes === null) return '';
  if (minutes === 0) return LIVE_PERMANENT_EXPIRES_AT;
  const base = Date.parse(String(row?.updated_at || row?.created_at || ''));
  if (Number.isNaN(base)) return '';
  return new Date(base + minutes * 60_000).toISOString();
}

// Un direct est « en cours » tant qu'il n'a pas expiré.
export function isCurrentLiveRow(row, now = Date.now()) {
  const raw = resolveLiveExpiry(row);
  if (!raw) return true;
  const expiry = Date.parse(raw);
  return Number.isNaN(expiry) || expiry > now;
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
    expiresAt: resolveLiveExpiry(row),
    displayMinutes: resolveLiveMinutes(row),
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

  const current = currentRow ? mapLiveRow(currentRow) : null;
  const archiveRows = withImages
    .filter((row) => !currentRow || String(row.id) !== String(currentRow.id))
    .slice(0, LIVE_ARCHIVE_LIMIT)
    .map(mapLiveRow);

  return {
    current,
    archive: archiveRows,
    images: current ? current.images : [],
    title: current?.title || LIVE_DEFAULT_TITLE,
    alt: current?.alt || LIVE_DEFAULT_ALT,
    updatedAt: current?.updatedAt || '',
    createdAt: current?.createdAt || '',
    expiresAt: current?.expiresAt || '',
  };
}
